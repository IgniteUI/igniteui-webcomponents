# Coding Guidelines

## General

1. Clear is better than clever. Write simple, readable code first.
2. Prefer long, descriptive names to short ones.
3. Use full import specifiers, with the file extension:

   ```ts
   // ✅ DO
   import * as foo from './foo.js';

   // ❌ DON'T
   import * as foo from './foo';
   ```

4. The TypeScript compiler options are strict. Do not change them.
5. Use `unknown`, not `any`. Use `object`, not `Object`.
6. Give function types an explicit shape. Do not use `Function`.
7. Do not use `namespace` or `enum`. Use union types.
8. Prefix internal API (properties, methods, getters, setters) with `_`.
9. Use `readonly` for properties that are not reassigned.
10. Give functions and methods explicit return types, unless the type is obvious or adds noise.
    A public getter of a component always has one, and so does a public field whose initializer
    is an imported constant: without it the manifest has no type, and `npm run check` fails.
    For the same reason, a parameter of a public method with a default value has a type:
    `stepUp(n: number = 1)`.
11. Do not use native private fields (`#field`). Use TypeScript `private` with a `_` prefix.

## Browser Support

The library supports the last 2 major versions of Chrome, Edge, Firefox, Opera and Safari. The `browserslist`
entry in `package.json` holds the same list.

1. A platform feature that all these versions have needs no feature detection and no fallback. Check each feature
   in the MDN browser compatibility data. Safari adds features in minor versions, so check against the first
   release of the older major version (for example 26.0, not 26.2).
2. Any other feature needs feature detection and a fallback that keeps the component usable.
3. When a fallback becomes redundant, remove it together with its tests.

## Element window

An application can move a library element into the document of another same-origin window, such as an iframe or a
popout from `window.open()`, and back. The **library window** loads the library and defines its elements. The
**element window** is the window of the document that holds an element now.

Code that depends on a window uses the element window at the time of the call, never the library window:

| Need                                                       | Use                                                                                                            |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| The window or the document of a node                        | `windowOf(node)` and `documentOf(node)` from `#internals/utils/element-window.js`                             |
| A timeout, an interval or a frame callback                  | `startTimeout`, `startInterval`, `requestFrame`, `createTimer(callback, delay, node)` or `createFrame(callback, node)` from `#internals/timing.js`. A timer whose window goes away first moves to the window of its node |
| A listener on the element window or its document            | `createMovableListener(events, listener)` from `#internals/utils/events.js`, which follows a move              |
| A setup that a module runs once in each document            | `onceForDocument(doc, key, setup)`                                                                             |
| State that a module keeps for each document                 | A `WeakMap` keyed by `Document`, or `createDocumentStore(create)` when the value needs the window. Never key by window: an iframe keeps its window when it navigates |
| A constructed sheet in a document or a shadow root          | `adoptStylesOnce(root, styles)`, or `sheetFor(styles, doc)`                                           |
| A type check of a node or an event                          | `isElement`, `isText`, `isHTMLElement(node, 'input')`, `isShadowRoot` from `#internals/utils/dom.js`, or a member check |
| `ResizeObserver`, `matchMedia`, `devicePixelRatio`, `CSS.highlights`, `navigator`, `ClipboardItem`, `EyeDropper` | The constructor or the member of `windowOf(node)`                                                     |
| A text write to the clipboard                               | `writeClipboardText(node, text)` from `#internals/utils/element-window.js`                                    |

`registerComponent()` handles the shadow root styles of every component, through `supportElementWindows()`. The
first render root in another window and each move adopt copies of the sheets, and a window that goes away runs the
disconnect path of its elements. Chromium and WebKit also remove the event listeners of those nodes, so the README asks
the application to move an element out before its window closes, or in its `pagehide`. The browser runs the
disconnect of a move after the adoption, so read the document of a disconnect from a field that the connect set, not
from `ownerDocument`.

The lint rules `no-restricted-globals` and `no-restricted-properties` reject the globals of the library window in
`src`. Some code must use the library window. Mark each such line with
`// oxlint-disable-next-line <rule> -- <reason>`, or with a comment where the rules do not see it, such as
`globalThis` as an argument:

- Create a library element in the library `document`, or with `document.importNode()`, and then move it. Only the
  library window defines the library elements, so the element of a `cloneNode()` or a `createElement()` in another
  document is not upgraded.
- The global theme: `configureTheme()` and `getTheme()`. All windows have one theme, and the application loads the
  theme CSS into each element window.
- An event or a value that the library makes keeps the realm of the library window, because the application code
  that listens to it runs there.
- A pure function or a feature test, such as `CSS.supports()` or `CSS.escape()`.
- The timer that frees a resource of the library window, such as the `URL.revokeObjectURL()` of a URL that
  `URL.createObjectURL()` made there. A timer of the element window stops when that window closes.

Reasons: one rule replaces a patch at each site. A hidden opener tab slows its timers and pauses its frames, so an
element in a popout uses the timers of its own window. An API that needs the focus or the user activation of its
window, such as a clipboard write or the eye dropper, fails in the opener of a popout: Chromium refuses a clipboard
write from the opener, which has no focus. The ghost of a drag or a resize goes into the document of its target, so
it shares the coordinates of the pointer in a scaled or nested iframe and in a popout.

In a spec, `frameFixture()` and `openPopout()` from `#internals/testing/helpers.spec.js` give a window to move a
fixture into.

## Project Structure

```
src/
├── animations/  # Animation players and presets            → #animations/*
├── components/  # One directory per component, each with its own spec.md
├── extras/      # Opt-in add-ons, one directory each with a README.md, published under `igniteui-webcomponents/extras`
├── internals/   # Shared building blocks, never public API  → #internals/*
├── styles/      # Global SCSS: utilities, mixins, themes
├── theming/     # Theming controller and types             → #theming/*
└── index.ts     # Public entry point of the package
```

`src/internals` holds the code that components share. None of it is public API:

| Path               | Contents                                                                                            |
| ------------------ | --------------------------------------------------------------------------------------------------- |
| `bases/`           | Abstract base classes: alert, combo box, group, option                                              |
| `controllers/`     | Reactive controllers. See [Controllers](#controllers).                                              |
| `date/`            | The `CalendarDay` model, date comparison and conversion helpers                                     |
| `decorators/`      | `coercedProperty`, `shadowOptions`, the Blazor markers                                              |
| `definitions/`     | `registerComponent`, `supportElementWindows`, `defineComponents`, `defineAllComponents`              |
| `directives/`      | The `resizable()` and `draggable()` pointer directives                                              |
| `i18n/`            | The localization controller and the deprecated EN resource shapes                                   |
| `mixins/`          | `EventEmitterMixin`, `I18nMixin`, `HostAriaMixin`, the form-associated mixins, mask behavior        |
| `templates/`       | Shared render fragments: `input-shell`, `masked-input`, `toggle-shell`, `slotted-icon`              |
| `testing/`         | Test helpers and shared suites. They are `*.spec.ts` files, and production code never imports them. |
| `utils/`           | Helpers split by domain: `arrays`, `dom`, `element-window`, `events`, `lit`, `math`, `objects`, `strings`, `tab-index`, `types` |
| `abort-handler.ts` | `createAbortHandle`, a resettable `AbortController`                                                 |
| `context.ts`       | The Lit context keys that components share                                                          |
| `mask-history.ts`  | `createMaskHistory`, the undo and redo history of the mask editors                                  |
| `part-map.ts`      | The `partMap` directive                                                                             |
| `timing.ts`        | `createTimer` and `createFrame` (restartable), and the timers and frames of the element window      |
| `validators.ts`    | The shared constraint validators                                                                    |

`src/index.ts` re-exports only a few approved symbols from `src/internals`:
`defineComponents`, `defineAllComponents`, the deprecated EN resource shapes, and the
`θ`-prefixed `@hidden @internal` helpers that sibling packages use. Do not add to that list.
To make a helper public, move it out of `internals` first.

## Components

- Put a component in `src/components/[component]/[component].ts`. The file has one export: the
  component class.
- Put its tests in `[component].spec.ts`, its specification in `spec.md` (see
  [Specifications](#specifications)) and its styles in `themes/`, all in the same directory.
- Use this structure and these region fences:

```ts
export default class IgcFooBarComponent extends LitElement {
  public static readonly tagName = 'igc-foo-bar';
  public static override styles = [componentBase, styles, shared];

  /* blazorSuppress */
  public static register(): void {
    // Defines the component and every component that it renders.
    registerComponent(IgcFooBarComponent, IgcFooChildComponent);
  }

  //#region Internal state and properties

  private readonly _slots = addSlotController(this, { slots: setSlots('prefix') });

  @state()
  protected _invalid = false;

  @query('input')
  private readonly _input?: HTMLInputElement;

  //#endregion

  //#region Public attributes and properties

  /**
   * The value of the component.
   * @attr
   */
  @property()
  public value = '';

  /**
   * Whether the component is disabled.
   * @attr
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public disabled = false;

  //#endregion

  constructor() {
    super();
    addThemingController(this, all);
    addSafeEventListener(this, 'input', this._handleInput);
  }

  //#region Lit lifecycle methods

  protected override willUpdate(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has('value')) {
      this._invalid = !this.value;
    }
  }

  protected override update(changedProperties: PropertyValues<this>): void {
    if (changedProperties.has('disabled')) {
      this._updateAriaDisabled();
    }
    super.update(changedProperties);
  }

  //#endregion

  //#region Event handlers

  private _handleInput(event: InputEvent): void {}

  //#endregion

  //#region Internal API

  private _updateAriaDisabled(): void {}

  //#endregion

  //#region Public API

  /** Resets the component to its initial state. */
  public reset(): void {}

  //#endregion

  protected _renderInput() {}

  protected override render() {
    return html`${this._renderInput()}`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'igc-foo-bar': IgcFooBarComponent;
  }
}
```

- Member order:
  1. Static members, with no region fence
  2. `Internal state and properties`: state, controllers, DOM queries, internal getters
  3. `Public attributes and properties`: public reactive properties and read-only getters
  4. The constructor, with no region fence
  5. `Lit lifecycle methods`
  6. `Event handlers`
  7. Regions named by behavior, such as `Keyboard navigation` or `Form integration`, and
     `Internal API`
  8. `Public API`
  9. Render methods and `render()`, with no region fence
- `HTMLElementTagNameMap` puts the element type into the `.d.ts` typings.
- React to property changes in the lifecycle:
  - `willUpdate()` computes derived state before render.
  - `update()` runs side effects that need the DOM. Call `super.update()`.
  - `@coercedProperty` coerces a value or runs a side effect on a change. See
    [Properties and Attributes](#properties-and-attributes).
  - Guard each branch with `changedProperties.has()`.
  - Override `requestUpdate()` only when a reaction cannot wait for the next update, also for
    a property of a base class. Lit calls it from the setter with the name and the old value.
    Call `super.requestUpdate()` first, and compare the value with the old value. The form
    mixin writes the `name` attribute there and submits the form value again. The radio
    moves to the group of a new `name`.
- Export a new component from `src/index.ts`, in alphabetical order:

  ```ts
  export { default as IgcFooBarComponent } from './components/foo-bar/foo-bar.js';
  ```

  Also add it to the list in `defineAllComponents.ts`.
- `register()` lists every component that the templates of the component render, directly.
  Do not rely on a dependency that registers it. `npm run check` verifies both rules.

- A mixin takes the base class as its first argument. If a leading config argument comes
  first, the manifest analyzer drops every inherited member. `npm run check` compares the
  public API with the committed `public-api.json` and fails on a removal or a type change.
  After you change a base class or a mixin, also compare `custom-elements.json` before and
  after the change: the snapshot does not cover protected members or `inheritedFrom`.
- Mixins and bases follow these contracts:

  | Contract                                                                           | Reason                                                                                   |
  | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
  | `I18nMixin(base, config)` takes the base first, like every mixin                   | With a leading config argument, the manifest analyzer drops every inherited member       |
  | The form-associated mixins already apply `HostAriaMixin`                           | A form component gets the host ARIA forwarding from them; do not apply it again          |
  | A base that emits before the leaf applies `EventEmitterMixin` declares `emitEvent` | `declare public emitEvent` types its calls; the leaf applies the mixin with the full map |

## Imports

- Import the cross-cutting directories through their `#` subpath alias, never with a relative
  path:

  | Directory        | Alias           |
  | ---------------- | --------------- |
  | `src/internals`  | `#internals/*`  |
  | `src/theming`    | `#theming/*`    |
  | `src/animations` | `#animations/*` |

  All other imports are relative, including imports from one component to another
  (`../icon/icon.js`). A file in an aliased directory uses relative paths for its own
  directory and the alias for a different one. The exception is the theme aggregator of a
  component, which is imported through `#themes/*` (see [Styles and Theming](#styles-and-theming)).

- The aliases are Node subpath imports. They are declared in the `imports` field of
  `package.json` (the sources) and of `scripts/_package.json` (the published manifest, with
  `dist` as the root). No build step rewrites them. `npm run check` enforces the rules with
  dependency-cruiser.

  > [!WARNING]
  > A new alias goes into **both** manifests. If it is only in `package.json`, the local
  > checks and tests pass, but the published package breaks for consumers.

  ```ts
  // ✅ DO
  import { addSlotController } from '#internals/controllers/slot.js';

  // ❌ DON'T
  import { addSlotController } from '../../internals/controllers/slot.js';
  ```

- oxfmt (`npm run format`) sorts the imports into one block, in this order: packages, `#`
  aliases, `../`, `./`. Type imports are sorted by path together with the other imports.

## Controllers

Before you write lifecycle code, look for a controller that already does it:

| Controller                                                    | Module                                      | Use for                                                        |
| ------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------------- |
| `addThemingController`                                        | `#theming/theming-controller.js`            | Theme resolution. **Required for every themed component.**     |
| `addSlotController` / `setSlots`                              | `#internals/controllers/slot.js`            | Observing and querying slotted content                         |
| `addInternalsController` / `internalsOf`                      | `#internals/controllers/internals.js`       | ElementInternals: ARIA, custom states, form value and validity |
| `addKeybindings`                                              | `#internals/controllers/key-bindings.js`    | Keyboard interaction. The key constants are in `keys.js`.      |
| `addRovingFocusController`                                    | `#internals/controllers/roving-focus.js`    | Arrow-key focus movement between items (roving tab index)      |
| `addAriaTarget` / `addAriaProjector` / `ariaBindings` / `hostAria` | `#internals/controllers/aria-projection.js` | Projecting composite ARIA across shadow roots, and forwarding the host name and description |
| `addToggleController` / `@toggleState`                        | `#internals/controllers/toggle.js`          | The open/close sequence and events of toggleable hosts; the decorator reports `open` writes |
| `addToggleCommands`                                           | `#internals/controllers/command.js`         | The `--show`, `--hide` and `--toggle` invoker commands         |
| `addIdRefResolver`                                            | `#internals/controllers/id-resolver.js`     | Resolving IDREF attributes to elements                         |
| `addRootClickController`                                      | `#internals/controllers/root-click.js`      | Closing overlays on an outside click                           |
| `addListboxPopup`                                             | `#internals/controllers/listbox-popup.js`   | The keys, clicks and selection of a single selection list in a popup, such as the select and the dropdown |
| `createMutationController` / `addResizeObserverController`    | `#internals/controllers/*-observer.js`      | Observing DOM mutations and size changes                       |
| `addGesturesController`                                       | `#internals/controllers/gestures.js`        | Swipe gestures                                                 |
| `addHiddenUntilFoundController`                               | `#internals/controllers/hidden-until-found.js` | Collapsed content with `hidden="until-found"`, so that find-in-page and a link to its content open the host |
| `addKeyboardFocusRing`                                        | `#internals/controllers/focus-ring.js`      | Focus styles for keyboard focus only                           |
| `addFullscreenController`                                     | `#internals/controllers/fullscreen.js`      | Fullscreen state                                               |
| `addAdoptedStylesController`                                  | `#internals/controllers/adopt-styles.js`    | Adopting document styles into a shadow root                    |
| `addContextProvider` / `addAsyncContextConsumer`              | `#internals/controllers/context-provider.js`, `async-consumer.js` | Sharing state between a parent and its children through Lit context |
| `createGroupRegistry`                                         | `#internals/controllers/group.js`           | Grouping peers by key, such as radios by `name`                |
| `addI18nController`                                           | `#internals/i18n/i18n-controller.js`        | Localized resource strings                                     |
| `addChangeMotion` / `addFieldChangeMotion`                    | `#animations/change-motion.js`              | Animating only a user change of the value state; a change from code, a setting or the first render shows at once. A host with ElementInternals lists the `instant` sheet (`styles/common/instant.css.js`) in `static styles` |
| `markUserChange` / `isUserChange`                             | `#internals/user-change.js`                 | Marking the update that a user action causes                   |
| `addCopyStatus`                                               | `#internals/controllers/copy-status.js`     | The copy result of a copy button: the latest one shows for one second and is announced after a short gap |

For pointer resizing and dragging, use the `resizable()` and `draggable()` directives from
`#internals/directives/`.

Store a controller in a `readonly` field that is initialized inline. Call these controllers in the
constructor instead: `addThemingController`, `addKeybindings`, and a controller that the component
never reads after it adds it, such as `addAriaProjector` or the combo navigation. TypeScript rejects
a private field that is never read. A component that reads one of them later, such as `igc-button`,
which calls `useStyles()` on its theming controller, stores it in a field.

A controller in a field:

```ts
private readonly _slots = addSlotController(this, {
  slots: setSlots('prefix', 'suffix'),
});
```

## Slots

- Use slots for content composition and document each one with `@slot`. The default slot holds
  the main content. Named slots (`prefix`, `suffix`, `header`) have one purpose each.
- Use `addSlotController` to query slotted content and to react to slot changes. Query the
  default slot with the `DefaultSlot` key (`'[default]'`). When the template depends on slotted
  content, query from `render()`, not from an `onChange` handler that stores state:

  ```ts
  protected override render() {
    const hasPrefix = this._slots.hasAssignedElements('prefix');
    const hasIcon = this._slots.hasAssignedElements('[default]', {
      selector: 'igc-icon',
    });
    // ...
  }
  ```

  Queries from `render()` see the slotted content in the first render too. A query that runs
  before it, such as from a setter, the first `willUpdate()` or an earlier controller, reports
  no content. In the first render, a query also reports content for a slot that the template
  does not render, and a flattened query does not return fallback content.

  A handler that keeps state, such as a list of child components, needs no option. The controller
  calls `onChange` once for each observed slot, in `slots` order, before the first render and after
  `willUpdate()`. Without `slots`, it makes one call, for the default slot. The queries of these
  calls see the slotted content. After a hydration, these calls run when the hydration ends. A
  controller without `onChange` makes no such calls.

  The first `willUpdate()` runs before these calls, so derive state from their results in the
  handler or in `update()`. A handler whose `firstUpdated()` does the first sync returns while
  `!this.hasUpdated`. When `render()` queries no slot and the handler writes the state that
  `render()` reads, set `requestUpdate: false`. Do not keep slot state from a template `slotchange`
  listener: it never runs after a hydration.

## Shadow DOM and CSS Parts

- All components use an open shadow root.
- Expose internal elements as CSS parts. Use `partMap` for conditional parts:

  ```ts
  import { partMap } from '#internals/part-map.js';

  /**
   * @csspart base - The main container.
   * @csspart input - The native input element.
   */
  protected override render() {
    return html`
      <div part=${partMap({ base: true, invalid: this._invalid })}>
        <input part="input" />
      </div>
    `;
  }
  ```

- Match parts with `[part~='base']`, not `[part='base']`, in SCSS and in a TypeScript selector
  such as `@query`. `partMap` emits a space-separated list, and an exact-match selector stops
  matching when a second name is added. Stylelint rejects `[part='…']`, and oxlint does too
  in `src`, outside the specs. To match a part with two names at the specificity of one, write
  `[part~='base']:where([part~='focused'])`. To skip a part that has another name too, write
  `[part~='dot']:where(:not([part~='active']))`.
- To delegate focus to an inner element, use `@shadowOptions`:

  ```ts
  import { shadowOptions } from '#internals/decorators/shadow-options.js';

  @shadowOptions({ delegatesFocus: true })
  export default class IgcInputComponent extends LitElement {}
  ```

## Styles and Theming

Styles are written in SCSS and compiled to Lit `css` templates. The `themes` directory of a
component has this layout:

```
themes/
├── [component].base.scss       # Structure and layout, theme-agnostic
├── shared/
│   ├── [component].common.scss # Cross-theme styling, sizing, CSS variables
│   └── [component].{bootstrap,material,fluent,indigo}.scss
├── light/
│   ├── _themes.scss            # digest-schema() of the light schemas
│   ├── [component].shared.scss # The full variable set from $base
│   └── [component].{bootstrap,material,fluent,indigo}.scss
├── dark/
│   ├── _themes.scss            # digest-schema() of the dark schemas
│   ├── [component].shared.scss # Optional: a dark base of the component's own
│   └── [component].{bootstrap,material,fluent,indigo}.scss
└── themes.ts                   # Composes everything into the `all` export
```

> [!IMPORTANT]
> `npm run build:styles` generates a `.css.ts` file next to each `.scss` file. The component
> imports it as `.css.js`. The generated files are gitignored. Do not edit or commit them.
> `npm run storybook` and `npm run test:watch` rebuild them when you save.

- The build compiles only `*.{base,common,shared,material,bootstrap,indigo,fluent}.scss` under
  `src/components/**`. It skips other names and does not warn. Give shared partials a `_`
  prefix and `@use` them.
- SCSS resolves against the `src` and `node_modules` load paths. Import global helpers with
  package-style specifiers:

  ```scss
  // ✅ DO
  @use 'styles/utilities' as *;
  @use 'igniteui-theming/sass/themes/schemas/components/light/badge' as *;

  // ❌ DON'T
  @use '../../../styles/utilities' as *;
  ```

- `src/styles/common/component.scss` holds the rules that every component shares: sizing,
  `box-sizing` and `[hidden]`. It compiles once, to `componentBase`. Put
  `componentBase` first in `static styles`. Do not `@use` this file in a base file. A
  component without `componentBase` that sets a host `display` puts the `[hidden]` rule
  alone, from `src/styles/common/hidden.css.js`, first in `static styles`.
- `src/styles/common/instant.scss` compiles to the `instant` sheet: the rule that turns off
  the transitions of a host with the `ig-instant` state. A component with `addChangeMotion`
  and ElementInternals puts it after `componentBase` (or `hidden`) in `static styles`. The
  "Library hosts" spec in `src/animations/change-motion.spec.ts` fails for a host that
  misses it.
- The theming controller adopts the scrollbar sheet of the theme
  (`src/components/scrollbar/themes/themes.ts`) after the element styles of every themed
  component. It sets `--sb-thumb-bg-color` and `--sb-track-bg-color` from `scrollbar-theme()` on
  `:host` and applies them with `scrollbar-color` and `scrollbar-width`. `scrollbar-color`
  inherits, so the parts take the colors of the host. `scrollbar-width` does not, so a part that
  scrolls and needs another width sets `scrollbar-width: var(--sb-width, <width>)` itself. Do not
  use `::-webkit-scrollbar`. `components/scrollbar/` is the one theme folder with no component:
  `#themes` and the single-theme build look only under `src/components`. Its aggregator has no
  `shared` sheet and no `_themes.scss`.
- Theme values come from the `igniteui-theming` schemas. `_themes.scss` digests them, and
  `var-get()` reads them. `light/[component].shared.scss` emits the full `$base` variable set.
  A light theme file emits only `diff($base, $theme)`. In dark mode, the component adopts the
  light theme sheet and then the dark sheet. Thus a dark file emits only the difference from
  the light theme of the same name, with `dark-overrides()`:

  ```scss
  // light/badge.bootstrap.scss
  @use 'styles/utilities' as *;
  @use 'themes' as *;

  $theme: $bootstrap;

  :host {
      @include css-vars-from-theme(diff($base, $theme));
  }

  // dark/badge.bootstrap.scss
  @use 'styles/utilities' as *;
  @use 'themes' as *;
  @use '../light/themes' as light;

  $theme: $bootstrap;

  :host {
      @include css-vars-from-theme(dark-overrides(light.$bootstrap, $theme));
  }
  ```

  If `dark/[component].shared.scss` declares a dark base, also give the two bases:
  `dark-overrides(light.$bootstrap, $theme, $base, light.$base)` (see `card/themes/dark/`).

- Do not hardcode colors or sizes. Use `var-get($theme, 'text-color')`, `contrast-color()`,
  `sizable()` and the `--ig-size` scale.
- Keep specificity low, and expose parts so that consumers can style the component.
- `themes.ts` is the only hand-written TypeScript file in `themes/`. It composes the styles
  into the `ComponentThemes` map for `addThemingController`: for each variant, a `shared`
  entry and one entry per theme. An entry lists its sheets in cascade order:
  `shared/[component].[theme]`, then `light/`, then (in the dark entry only) `dark/`. See
  `badge/themes/themes.ts`.
- Import the aggregator through the `#themes` alias, with its path under `src/components`:

  ```ts
  // ✅ DO
  import { all } from '#themes/badge/themes/themes.js';

  // ❌ DON'T
  import { all } from './themes/themes.js';
  ```

  A component imports its base and `shared/*.common` styles directly, and every per-theme
  style through the aggregator. In the published package, the alias selects a single-theme
  copy of the aggregator when the consumer sets an `igc-theme-<name>` condition (README,
  "Bundling a single theme"). The build generates these copies and fails on a relative
  aggregator import, or on a per-theme style that reaches a bundle for another theme.

## Accessibility

Accessibility is mandatory. Each component must pass an a11y audit in its tests and meet
WCAG 2.1 Level AA.

- Use semantic elements (`<button>`, `<input>`), not `<div>` elements with click handlers.
- Set ARIA with `addInternalsController`:

  ```ts
  private readonly _internals = addInternalsController(this, {
    initialARIA: { role: 'button', ariaLabel: 'Close' },
  });

  this._internals.setARIA({ ariaExpanded: `${this.open}` });
  ```

- If tooling that reads only content attributes must see the role, set `reflectRole: true`.
  axe in an application is such a tool. The specs and Storybook let axe read the internals
  through `src/internals/testing/axe-internals.spec.ts`. Do not write `this.role = '…'`. The controller writes the role
  attribute on connect and on each `setARIA()` role change. It does not override a `role`
  attribute that the author sets.
- To reach the internals of another component (composite hosts, specs), use `internalsOf()`.
  Do not add `public` members tagged `@hidden` or `@internal` for this.
- Interactive components need keyboard support: Tab, arrow keys, Enter/Space, Escape and
  Home/End, as applicable. Use `addKeybindings`:

  ```ts
  import { addKeybindings } from '#internals/controllers/key-bindings.js';
  import { arrowDown, arrowUp, enterKey } from '#internals/controllers/keys.js';

  constructor() {
    super();
    addKeybindings(this, {
      skip: () => this.disabled,
      bindingDefaults: { preventDefault: true },
    })
      .set(arrowDown, this._navigateNext)
      .set(arrowUp, this._navigatePrevious)
      .set(enterKey, this._handleActivate);
  }
  ```

- For arrow-key focus movement between items, use `addRovingFocusController`. If an item uses
  `delegatesFocus`, put its roving tab index on the host. A `tabindex="-1"` on an inner element
  does not remove the item from the tab order.
- Make focus visible, and keep the focus order logical. Give text alternatives for non-text
  content.

### ARIA across shadow boundaries

Shadow DOM breaks two things that ARIA needs: the identity of the focused element, and IDREF
resolution. This affects composite components (select, combo, the date pickers) that wrap an
input-shaped component:

- A host with `delegatesFocus` must **not** set `role` or `aria-*` on itself or on its wrapper.
  Assistive technology reads the native editor that receives focus, one shadow root deeper.
- IDREF relations (`aria-controls`, `aria-describedby`, `aria-labelledby`,
  `aria-activedescendant`) resolve only in one tree scope. A reference from the native editor
  to an element in the shadow root of the host does not work. Send these relations as
  **element references** through ARIA element reflection (`ariaControlsElements`, …), which
  resolves into ancestor scopes. The attribute and the property are two views of one
  relation, and a set of the property clears the attribute. Use one form per relation, not
  both.

`#internals/controllers/aria-projection.js` implements this as a pair of controllers:

- **Editor side.** Each input-shaped component (input, textarea, mask input, date-time input)
  is a projection target. It applies the resolved bindings to its native editor with the
  `ariaBindings()` directive:

  ```ts
  // Resolves the own helper-text element, or null.
  protected readonly _ariaTarget = addAriaTarget(this, () =>
    helperText(this, this._slots)
  );

  protected _renderInput() {
    return html`<input ${ariaBindings(this._ariaTarget.resolveBindings())} />`;
  }
  ```

- **Host side.** The composite component declares the state that it projects. After each
  host update, the controller sends the state to the target. It skips equal state and retries
  for targets that upgrade late:

  ```ts
  // in the select component
  addAriaProjector(this, {
    target: () => this._input,
    state: () => ({
      role: 'combobox',
      hasPopup: 'listbox',
      expanded: `${this.open}`,
      controls: this._list ? [this._list] : null,
    }),
  });
  ```

  The projector adds the name of the host (`resolveNaming`), the `igc-validator` helper text in
  the host's shadow root, and the host `aria-describedby`. An own label is a non-empty `label`.
  Pass `naming: false` to project no name and no helper text.

- The target copies the projected `role` and `hasPopup` to `data-role` and `data-haspopup` on
  the input component. These are **styling hooks**, because `:host()` selectors cannot see
  ARIA on the native editor. Theme selectors for composite anchors use the `data-*`
  attributes, never `role` or `aria-*`.

### Forwarding the host name and description

The host `aria-label`, `aria-labelledby` and `aria-describedby` must reach the element in the
shadow root that has the role or the focus:

- Add `HostAriaMixin` from `#internals/mixins/host-aria.js` as the innermost mixin. It renders
  the host again when one of these attributes changes. Override `_handleHostAriaChange()` only
  for a synchronous update, as the icon does. Do not add an own `observedAttributes` for these
  attributes.
- Bind `${ariaBindings(hostAria(this))}` on that element. `hostAria(host, ownLabel, description)`
  joins `resolveNaming` with the description: the own description first, then the host one.
- The naming order of form controls is: host `aria-labelledby`, external `<label>`, own label,
  host `aria-label`. A button follows the native order instead: host `aria-labelledby`, host
  `aria-label`, `<label>`, content.
- A form associated host also calls `trackLabels(this)`, because no event reports a new
  `<label>`. The form mixins and the button base already do.

Testing cross-root ARIA:

- Use the shared suites in `src/internals/testing/form-testbed.spec.ts`:
  `runExternalLabelAssociationTests` (an external `<label>` through `for` or nesting, and the
  host description) and `runAriaProjectionTests` (the host semantics on the native editor).
  For other components, use `runHostAriaTests` from `src/internals/testing/host-aria.spec.ts`.
- Check reflected relations by identity (`input.ariaControlsElements[0] === list`), not by
  the attribute. Reflection clears the attribute.

## Testing

Each component has tests in `[component].spec.ts`. They cover:

1. The a11y audit (mandatory):
   ```ts
   it('passes the a11y audit', async () => {
     const el = await fixture<IgcComponentComponent>(
       html`<igc-component></igc-component>`
     );
     await expect(el).shadowDom.to.be.accessible();
     await expect(el).to.be.accessible();
   });
   ```
2. The default values
3. Property and attribute sets, and reflection
4. Events
5. User interaction (pointer and keyboard)
6. Edge cases

- Call `defineComponents()` in `before()`:

  ```ts
  import { defineComponents } from '#internals/definitions/defineComponents.js';

  describe('Component', () => {
    before(() => {
      defineComponents(IgcComponentComponent);
    });
  });
  ```

- After a programmatic change, `await elementUpdated(element)` before you assert.
- Test the light DOM and the shadow DOM (`expect(el).dom…`, `expect(el).shadowDom…`).
- Use the shared helpers in `#internals/testing/`. Each module there has a row in one of these
  tables, and `npm run check` fails when a module has none.

  Shared suites and helpers, for any component:

  | Module                        | Provides                                                                                                          |
  | ----------------------------- | ----------------------------------------------------------------------------------------------------------------- |
  | `simulate.spec.js`            | `simulateClick`, `simulateKeyboard`, `simulatePointerDown`, `simulateInput`, …                                    |
  | `helpers.spec.js`             | Animation, focus, scroll and style helpers, `frameFixture`, `openPopout`, `axeHiddenLabelOptions`, `expectRejection` and `systemColor` |
  | `motion.spec.js`              | `transitionsIn` and `withTheme`                                                                                   |
  | `form-testbed.spec.js`        | `createFormAssociatedTestBed`, `captureSubmit` and the shared label and ARIA projection suites                    |
  | `validity-helpers.spec.js`    | Validity assertions and `runValidationContainerTests`. Await it.                                                  |
  | `host-aria.spec.js`           | `runHostAriaTests`, for a component that forwards the host name and description                                   |
  | `first-render.spec.js`        | `readFirstUpdate`, `runFirstRenderLabelTests`, and `parseServerRendered` with `waitForHydration`                  |
  | `focus-before-render.spec.js` | `runFocusBeforeRenderTests`                                                                                       |
  | `hidden-ancestor.spec.js`     | `runHiddenAncestorTests`: a hidden ancestor hides the component at once, in each theme                            |
  | `disabled-popup.spec.js`      | `runDisabledPopupTests`: a disabled component with a popup stays closed                                           |
  | `listbox-popup.spec.js`       | `runListboxPopupTests`: the popup rules of `decideListboxIntent` for keys and item clicks                         |
  | `invoker-commands.spec.js`    | `runInvokerCommandsTests`                                                                                         |
  | `value-state.spec.js`         | `runValueStateMotionTests`, `runSettingMotionTests`, `instantMarksEnded`, `hasInstantMark` and `transitionsAfter` |
  | `defined-tags.spec.js`        | `definedTags` and `fixtureTag`, for a check over every component                                                  |
  | `fast-check-setup.spec.js`    | `fc` with the seed, `SLOW_PROPERTY_RUNS`, `orderedPair` and `withFixture`                                         |

  Helpers of one component family:

  | Module                     | Provides                                                                                                        |
  | -------------------------- | --------------------------------------------------------------------------------------------------------------- |
  | `alert.spec.js`            | `runAlertTests`: the display time and the `container` positioning of the snackbar and the toast                 |
  | `calendar.spec.js`         | DOM getters of the calendar views (`getCalendarDOM`, `getDayViewDOM`, …), for the calendar and the date pickers |
  | `combo.spec.js`            | Combo data, DOM getters and waits (`getComboDOM`, `openComboPopover`, `expectActiveOption`, …)                  |
  | `commit-session.spec.js`   | `createRecordingPicker`, for the commit session of the date pickers                                             |
  | `date-arbitraries.spec.js` | Date arbitraries, wall clocks and `assumeWallClock` for date properties                                         |
  | `qr-decoder.spec.js`       | `prepareQrDecoder`, `readQr` for an image and `readQrMatrix` for a QR matrix                                    |
  | `qr-ec-blocks.spec.js`     | `EC_BLOCKS_FIXTURE`, the ISO/IEC 18004 block table that the QR model specs compare with                         |
  | `speech-to-text.spec.js`   | `createListener` and `expectProviderRejection`, for the speech-to-text provider specs                           |
  | `streams.spec.js`          | `createFeed`, a `ReadableStream` that the spec feeds and that records a cancel                                  |

  Test-page setup. `testRunnerHtml` in `web-test-runner.config.mjs` loads these modules for
  every test file, before mocha. A spec does not import them.

  | Module                     | Provides                                                                                                 |
  | -------------------------- | -------------------------------------------------------------------------------------------------------- |
  | `assertion-errors.spec.ts` | Sends a failed assertion on an uncloneable value (a sinon spy, a DOM node) to Node in its inspected form |
  | `inner-events.spec.ts`     | Fails a test file when an `igc*` event of an inner element reaches a component host                      |
  | `axe-internals.spec.ts`    | Lets axe read the `ElementInternals` ARIA of the components                                              |

  Use the simulated events, not `element.click()` or a hand-built `KeyboardEvent`. They send
  the full event sequence of a real user interaction.

- Do not import one component spec from another, because that runs the imported suite again.
  Put shared helpers in `src/internals/testing/`.
- The `## Test scenarios` section of the [specification](#specifications) mirrors the suite.
  When you add or remove a test, update that section in the same change.

### Property-based tests

A parser, converter or serializer that takes user or stored input also gets property-based
(fuzz) tests with [fast-check](https://fast-check.dev/):

- Put them in `[module].property.spec.ts` next to the module. Import `fc` from
  `#internals/testing/fast-check-setup.spec.js`, which sets the seed.
- Test properties that hold for all input: round-trips, invariants, and no throws. Where
  possible, use an oracle that does not use the code under test.
- Generate Unicode input (`fc.string({ unit: 'grapheme' })`), not only ASCII.
- Keep each test well below the 3000 ms timeout. A property that renders components uses
  `{ numRuns: SLOW_PROPERTY_RUNS }` and `withFixture`, which gives each run a new fixture.
- Use `Object.is` for values that can be `NaN`. Chai `equal` uses `===`.
- A date property with defaulted parts uses `assumeWallClock`. It skips a wall clock in a
  daylight saving gap. CI runs in UTC and does not show these cases.
- When a property fails, fix the code and add the counterexample to the example-based suite.
  See [CONTRIBUTING.md](CONTRIBUTING.md#property-based-tests) to replay it.

## Properties and Attributes

- Property names are camelCase. Attribute names are kebab-case. Properties that copy standard
  HTML attributes use the HTML name (`readOnly` → `readonly`, `minLength` → `minlength`). Write
  the attribute name explicitly for these properties and for multi-word properties:

  ```ts
  // ✅ DO
  /**
   * The orientation of the header.
   * @attr header-orientation
   */
  @property({ attribute: 'header-orientation' })
  public headerOrientation: 'vertical' | 'horizontal' = 'horizontal';

  // ❌ DON'T
  @property({ attribute: 'headerOrientation' })
  public headerOrientation: 'vertical' | 'horizontal' = 'horizontal';
  ```

- A boolean attribute must default to `false`. Any presence of the attribute means `true`, so a
  `true` default cannot be turned off from markup. Rename the property (`enabled` →
  `disabled`), or use a string or number attribute.

  ```ts
  // ✅ DO
  /**
   * Whether user interaction with the component is disabled.
   * @attr
   * @default false
   */
  @property({ type: Boolean, reflect: true })
  public disabled = false;

  // ❌ DON'T
  @property({ type: Boolean, reflect: true })
  public enabled = true;
  ```

- Reflect only primitive properties that affect styling or accessibility. Never reflect
  objects or arrays.
- Give complex types (objects, arrays, functions) `attribute: false`:

  ```ts
  /** The items that the component renders. */
  @property({ attribute: false })
  public items: Array<Item> = [];
  ```

  Exception: the array `value` of a form control, such as the combo or the button group, has a
  JSON `value` attribute, because the attribute is the default value of a form reset. Parse it with
  `readArrayAttribute()` from `#internals/mixins/forms/form-transformers.js`.

- To coerce a value or run a side effect on a change, use `@coercedProperty` below `@property`.
  Do not write a backing-field accessor pair:

  ```ts
  import { coercedProperty } from '#internals/decorators/coerced-property.js';

  @property({ type: Number })
  @coercedProperty<number, IgcTileComponent>({
    transform: ({ value }) => Math.trunc(asNumber(value)), // coerces each incoming value
    onChange: ({ value, host }) => {                       // runs after each later set
      host.style.order = value.toString();
    },
  })
  public position = -1;
  ```

  Keep the field initializer. It gives the default value, and `onChange` does not run for it.
  Use hand-written accessors only for a computed getter or for storage outside the instance.
  To share a config between the properties of one class, put it in a static field, as
  `IgcHighlightComponent._search` does. To share a config between classes, export it from
  a module, as `reflectReadOnly` in `#internals/mixins/forms/associated.js` does. When the
  config needs state that is private to a module, export a decorator factory from that
  module, as `toggleState()` in `#internals/controllers/toggle.js` does.

## Custom Events

- Emit events only for user interaction, not for property sets or method calls.
- Extend `EventEmitterMixin` with a typed event map:

  ```ts
  export interface IgcFooBarEventMap {
    igcStateChanging: CustomEvent<Record<string, unknown>>; // cancelable
    igcStateChange: CustomEvent<Record<string, unknown>>;
  }

  export default class IgcFooBarComponent extends EventEmitterMixin<IgcFooBarEventMap>(
    LitElement
  ) {}
  ```

  For a base class other than `LitElement`, give its type as the second type argument:
  `EventEmitterMixin<IgcFooBarEventMap, typeof IgcFooBaseComponent>(IgcFooBaseComponent)`. Do
  not use `Constructor<…>` there, because it removes the statics of the base and `static styles`
  then cannot take `override`.

- Declare the event map in the module of the class that emits the events. When `src/index.ts`
  exports the class, export the map too, as `export type { IgcFooBarEventMap } from …`. The
  public API snapshot then records it.
- Event names are camelCase with an `igc` prefix. Cancelable events usually end in `-ing`.
- By default, `emitEvent` sends an event that bubbles, is composed and is not cancelable. An event
  with `bubbles: false` is also not composed, because a composed event reaches the listeners on
  each shadow host around the target. For a cancelable event, check the return value:

  ```ts
  if (!this.emitEvent('igcOpening', { cancelable: true, detail: data })) {
    return; // canceled
  }
  ```

- A composite stops the `igc*` events of the components in its shadow root. Otherwise they reach
  the listeners on the host, with a detail that the host does not own. Stop them on the inner
  element: call `event.stopPropagation()` in the handler, or bind `stopPropagation` from
  `#internals/utils/events.js` when there is no handler. A listener on the host is not
  sufficient, because the other listeners on the host still run. The test runner loads
  `src/internals/testing/inner-events.spec.ts`, which fails a spec file when such an event
  reaches a host.

  ```ts
  html`<igc-input @igcInput=${this._handleInput} @igcChange=${stopPropagation}></igc-input>`;
  ```

## Form Integration

Form controls extend a mixin from `#internals/mixins/forms/`:

| Mixin                                 | Use for                                       |
| ------------------------------------- | --------------------------------------------- |
| `FormAssociatedMixin`                 | Value-based controls. Adds `defaultValue`.     |
| `FormAssociatedRequiredMixin`         | The same, and a `required` attribute           |
| `FormAssociatedCheckboxMixin`         | Checked-based controls. Adds `defaultChecked`. |
| `FormAssociatedCheckboxRequiredMixin` | The same, and a `required` attribute           |

The mixins supply `name`, `disabled`, `invalid`, `form`, `validity`, `validationMessage`,
`willValidate`, `checkValidity()`, `reportValidity()` and `setCustomValidity()`. The component
supplies its value state and its validators:

```ts
import { FormAssociatedRequiredMixin } from '#internals/mixins/forms/associated-required.js';
import { createFormValueState } from '#internals/mixins/forms/form-value.js';
import { maxLengthValidator, requiredValidator } from '#internals/validators.js';

const validators = [requiredValidator, maxLengthValidator];

export default class IgcInputComponent extends FormAssociatedRequiredMixin(
  LitElement
) {
  protected override readonly _formValue = createFormValueState(this, {
    initialValue: '',
  });

  protected override get __validators() {
    return validators;
  }
}
```

- Use the validators in `#internals/validators.js` (`requiredValidator`, `minLengthValidator`,
  `patternValidator`, `minValidator`, `stepValidator`, `minDateValidator`, …). Do not write
  your own checks. `valueMissing` stops the other checks, so a required control shows the
  required message first.
- For non-string values, pass transformers to `createFormValueState`. See
  `form-transformers.ts` (`FormValueDateTimeTransformers`, `FormValueNumberTransformers`, …).
- A `setFormValue` transformer that reads a host property, such as `name` or a mode, lists that
  property in `reads`. A change of a listed property submits the value again at once. Without
  the entry, the submitted value stays stale until the next value write.

**Updating the value.** `setValueAndFormState()` writes the value, sends it to the form and
validates again. Use it in the public setter and in the input handlers. A set of
`_formValue.value` alone updates only the component, and the submitted value becomes stale:

```ts
private _handleInput(event: InputEvent): void {
  this._formValue.setValueAndFormState((event.target as HTMLInputElement).value);
}

/**
 * The value of the control.
 * @attr
 */
@property()
public set value(value: string) {
  this._formValue.setValueAndFormState(value);
}

public get value(): string {
  return this._formValue.value;
}
```

**Validation lifecycle.** The mixins copy the native lifecycle. Use their hooks and do not
duplicate them:

- `_validate()` runs the validators and updates the validity. The first connect, a value write
  and a constraint change run it. A validator lists the constraints that it reads in `reads`:
  the host properties other than the value, such as `required`, `minLength` or `type`. A change
  of a listed constraint, or of the list that `__validators` returns, validates again at once.
  Do not call `_validate()` from a constraint setter. When a validator reads private state, such
  as the radio group state, the control calls `_validate()` when that state changes.
- The `ig-invalid` custom state applies the invalid styles, but only after the control is
  touched: a blur or a failed submit. A disabled control is not validated and never shows
  invalid styles.
- `invalid` is a visual state and is not reflected. Its getter returns the effective state:
  a touched control that fails validation reads `true` after you set `false`.
- Bind `@blur` on the native editor to `_handleBlur` (touches and validates), and both
  `@keydown` and `@keypress` to `_handleEnterKey`. It submits as native implicit submission
  does: a click on the default button, or `form.requestSubmit()` from the only text field of a
  form with no submit button. A text field control overrides `_blocksImplicitSubmission` to
  return `true`.
- `formResetCallback` restores the default through the public `value` or `checked` setter, so
  clamping applies. It also clears the pristine, touched and developer-set invalid states.
  Override it only for state that the mixin does not know, and call
  `super.formResetCallback()`.

**Testing.** Use `createFormAssociatedTestBed` from `#internals/testing/form-testbed.spec.js`
and the assertions in `validity-helpers.spec.js`. The test bed puts the control in a real
`<form>` and gives submit, reset and restore helpers.

## Localization

Default English strings come from `igniteui-i18n-core`. A component that exposes `locale` and
`resourceStrings` uses `I18nMixin`. The base class is the first argument:

```ts
import { ChipResourceStringsEN, type IChipResourceStrings } from 'igniteui-i18n-core';
import type { I18nControllerConfig } from '#internals/i18n/i18n-controller.js';
import { I18nMixin } from '#internals/mixins/i18n.js';

const i18n: I18nControllerConfig<IChipResourceStrings> = {
  defaultEN: ChipResourceStringsEN,
};

export default class IgcChipComponent extends I18nMixin(LitElement, i18n) {
  protected override render() {
    return html`<button aria-label=${this.resourceStrings.chip_remove}></button>`;
  }
}
```

- A component that only needs the locale, and no public resource API, calls
  `addLocaleController` directly (see `date-time-input.base.ts`).
- Do not put user-facing text in a template. Read it from the resource strings, so that it
  follows the active locale and consumer overrides.
- Format dates and times with `getDateTimeFormat` / `formatDisplayDate` from
  `#internals/i18n/i18n-controller.js`. Do not create `Intl` formatters ad hoc.
- `src/internals/i18n/EN/` holds the resource shapes deprecated since 7.2.0. Do not add to it.

## Performance

- Prevent unnecessary renders:
  - Use `@state()` for internal reactive state, not `@property()`.
  - Guard lifecycle work with `changedProperties.has()`.
  - Implement `shouldUpdate()` only when a condition must block an update.
- Use the Lit directives where they fit: `cache()` for expensive template branches, `live()`
  for two-way bindings, and `ifDefined()` for optional attributes. Use `bindIf()` from
  `#internals/utils/lit.js` when the bound value is not the condition.
- Listeners:
  - Lit manages template listeners (`@event`) and listeners on the host. They need no clean-up.
    Add host listeners with `addSafeEventListener` from `#internals/utils/events.js`, which does
    nothing during SSR. `addSafeEventListeners` adds one listener object for several events.
  - Add a listener on another target (the element window or its document) in `connectedCallback`
    and remove it in `disconnectedCallback`. Use an arrow function field, so that both calls get the same
    function:

    ```ts
    private _view?: Window;

    constructor() {
      super();
      addSafeEventListener(this, 'click', this._handleClick);
    }

    public override connectedCallback(): void {
      super.connectedCallback();
      // The element window, as the host can move into another window.
      this._view = windowOf(this);
      this._view?.addEventListener('resize', this._handleResize);
    }

    public override disconnectedCallback(): void {
      this._view?.removeEventListener('resize', this._handleResize);
      super.disconnectedCallback();
    }

    private readonly _handleResize = (): void => {
      // ...
    };
    ```

## Common Pitfalls

### 1. Forgetting `super` in lifecycle methods

An override of `connectedCallback`, `disconnectedCallback`, `update` or `formResetCallback`
must call the `super` method.

### 2. Mutating objects or arrays in place

Lit does not detect mutations. Assign a new instance:

```ts
// ❌ DON'T
this.items.push(newItem);

// ✅ DO
this.items = [...this.items, newItem];
```

### 3. Accessing the shadow DOM too early

The shadow DOM does not exist in the constructor. Use `firstUpdated()` or later.

### 4. Awaiting in `update()`

`update()` is synchronous. If you await before `super.update()`, the render is late and the
result is not defined. Start the async work without an await, cancel the previous run, and
write the result to reactive state:

```ts
private readonly _abortHandle = createAbortHandle();

protected override update(changedProperties: PropertyValues<this>): void {
  if (changedProperties.has('src')) {
    this._abortHandle.abort();
    this._load(this._abortHandle.signal); // sets a @state() field when done
  }
  super.update(changedProperties);
}
```

See `src/components/qr-code/qr-code.ts`.

### 5. Forgetting the theming controller

A component with themed styles calls `addThemingController(this, all)` in its constructor.
Without it, the component does not react to theme changes. A component with no themed styles
does not need it, for example `slider-label.ts`, which renders only hidden light DOM.

### 6. Editing generated files

The `.css.ts` files are build output. Edit the `.scss` source. `npm run build:styles`
overwrites other edits.

### 7. Reaching for the library window

`document.querySelector()`, `window.addEventListener()`, `setTimeout()` and
`instanceof HTMLElement` work only while the element is in the library window. After the
application moves the element into an iframe or a popout, they read the wrong document, miss
the events or fail. See [Element window](#element-window).

## API Documentation

- Use standard JSDoc. TypeDoc and the manifest analyzer infer most of the API from the
  TypeScript code, so `@param`, `@returns`, `@private`, `@static` and similar tags are not
  necessary.
- For slots, CSS parts and CSS custom properties, follow the
  [CEM analyzer guide](https://custom-elements-manifest.open-wc.org/analyzer/getting-started/#documenting-your-components).
- `custom-elements.json`, Storybook and the Angular / React / Blazor wrapper docs copy each
  description as it is. Write product documentation:
  - **No `igc-` tag names in prose.** Write "the carousel", not `igc-carousel`. Tag names are
    allowed only in `@element`, fenced `@example` blocks, literal event or attribute names
    that contain `igc-`, and `@internal` / `@hidden` members. This rule does not apply to
    [specifications](#specifications).
  - **Do not repeat the tag.** Write "The label of the control.", not "The label attribute of
    the control."
  - **No `Gets/Sets`.** Say what the value is. Add a second sentence for side effects.
  - **Booleans start with "Whether …"** and describe the `true` state. Check the
    implementation, because `hide*` and `disable*` names invert the sentence.
  - Use present tense.
- Put the description first and the tags after it:

  ```ts
  // ✅ DO
  /**
   * Whether user interaction with the component is disabled.
   * @attr
   * @default false
   */

  /**
   * Shows the identity of a user, for example in a user profile.
   *
   * @element igc-avatar
   *
   * @slot - Renders an icon inside the default slot.
   *
   * @csspart base - The base wrapper of the avatar.
   * @csspart initials - The initials wrapper of the avatar.
   */

  // ❌ DON'T
  /**
   * @attr
   * Whether user interaction with the component is disabled.
   */
  ```

- Some properties write their own attribute and do not use the `reflect` option of
  `@property`. Put `@reflect` after `@attr` on them, so the manifest shows them as reflected.
  Examples are `name`, `disabled` and `readOnly` of the form controls.
- A deprecated member uses this format:
  ``@deprecated since [SemVer]. Use the `[new API]` [type] instead.``

  ```ts
  /**
   * Updates the state of the component.
   *
   * @deprecated since 1.2.3. Use the `setState()` method instead.
   */
  public updateState(state: T) {}
  ```

- After you change a description, run `npm run cem`. Storybook reads the descriptions and
  the controls from `custom-elements.json`. `npm run public-api:update` rewrites the
  committed API files.

## Specifications

Each public component directory has a `spec.md`: the behavioral contract of the component. An extra that no component
specification covers, such as `src/extras/qr-payloads`, has one too.
JSDoc documents one API member. The specification documents the whole component: its purpose,
its behavior, its keyboard and assistive technology support, its test coverage, and its
limits.

[`src/components/splitter/spec.md`](../src/components/splitter/spec.md) is the structural
reference:

```markdown
# [Name] specification

- [table of contents]

## Revision history
## Overview
### Key features
### Acceptance criteria
## User stories
### End-user stories
### Developer stories
## Functionality
### End-user experience
### Developer experience
### Localization
### Keyboard interactions
## API
### Properties and attributes
### Methods
### Events
### Slots
### CSS Shadow parts
## Test scenarios
## Assumptions and limitations
## Accessibility
### ARIA roles and properties
### Keyboard support
### Right to Left support
```

The skeleton is a default, not a schema:

- If a section does not apply, write "None applicable." instead of removing it. Then a reader
  can see the difference between a missing feature and a missing document. Remove a section
  only if the whole area has no meaning for the component. For example, the validation
  container has no `## Assumptions and limitations`.
- Add sections where a component needs them: `### CSS custom properties` for the rating and
  the highlight, `### Terms` for the carousel.
- A directory with several components can split `## API` into one subsection for each
  component, as the card and the list do.

### Rules

- **One specification per directory.** It documents every component in the directory. The
  button and the icon button share `button/spec.md`.
- **Internal components get a specification** if other components depend on their behavior:
  the validation container, the popover and the focus trap.
- **The table of contents is maintained by hand.** Each `##` and `###` heading has an entry.
  Anchors follow the GitHub slug rules: lowercase, no punctuation, spaces to hyphens, and
  duplicates get `-1`, `-2`.
- **No ownership, approval or sign-off sections**, and no author column. Git records the
  authors.
- **The revision history is a table** of `Version | Date | Notes`. It starts at version 1. Each
  change to the specification adds a row.
- **Keep design hand-off links.** A Figma link goes under `### End-user experience`. If there
  is no link, say so. Do not leave a placeholder.
- **Tag names are allowed.** The `igc-` rule applies to JSDoc, not to repository documentation.
- **Link sibling specifications relatively**: `[the popover](../popover/spec.md)`, or
  `../popover/spec.md#keyboard-interactions` for a heading.
- **Test scenarios mirror the suite.** Use one subsection for each `describe` block, with the
  same name, and number the scenarios contiguously across the section. When a spec file has
  one root block, a subsection of its child block can also be named `<root title> - <title>`.
  A subsection named after a shared suite (`External label association`) covers it. Name the
  shared runners that the suite uses. Do not repeat what they check.
- **List each scenario subsection in the table of contents**, when the specification has one.
  `npm run check-spec-scenarios` fails on a missing entry and on a `#anchor` link that matches
  no heading.
- **State the gaps.** Put documented behavior that no test covers under
  `### Not covered by the suite`.
- **Describe the code as it is.** If the implementation differs from the design, correct the
  specification.

### Keeping it current

A behavior change is complete only when the specification describes it:

| Change                                               | Section to update                                               |
| ---------------------------------------------------- | --------------------------------------------------------------- |
| Property, method, event, slot, part, custom property | The matching `## API` table, with the same wording as the JSDoc |
| New or changed keyboard interaction                  | `### Keyboard interactions` and `### Keyboard support`          |
| New or changed role or ARIA state                    | `### ARIA roles and properties`                                 |
| New behavior that needs an example                   | A subsection under `### Developer experience`                   |
| New or changed resource string                       | `### Localization`                                              |
| New constraint, precedence rule or unsupported case  | `## Assumptions and limitations`                                |
| New or removed tests                                 | `## Test scenarios`, renumbered                                 |
| Any of the above                                     | `## Revision history`                                           |

A deprecated member keeps its API row, with the version and the replacement, and gets a
revision history row.

## Storybook

Each component has a story in `stories/[component-name].stories.ts`. Storybook reads
`custom-elements.json` (the `customElements` field of `package.json`) and makes the rows of the
Controls panel and the component description from it. `npm run storybook:build` runs
`npm run cem` first. `npm run storybook` runs it only when the file is missing, and
`cem:watch` keeps the file current.

- The meta has only the `title` and the `component` tag, and the overrides that the stories
  need. Type it with the component class: `Meta<IgcBadgeComponent>` and
  `StoryObj<IgcBadgeComponent>`.
- A **scenario story** shows the component in a realistic use. It has no controls: the preview
  turns them off for every story.
- A **playground story** turns the controls on with
  `controls: { disable: false, include: [...] }`. The list names the args that its render
  reads, with `satisfies (keyof IgcBadgeComponent)[]`, so a renamed property fails
  `npm run check-stories`.
- A playground starts from the component defaults. Set `args` only for values that differ from
  them.
- Bind an arg to its property with `orDefault()` from `stories/story.ts`, or with `?attr` for a
  boolean. `orDefault()` leaves an unset arg unbound. When the arg becomes unset again, for
  example after Reset controls, the property gets its default back.
- `include` matches the row name. The preview hides the part and slot rows that have the name
  of an included property, so only the property row shows.
- When the manifest has no type for a property, docgen gives it no control. Add an `argTypes`
  override with the control.
- The preview logs every `igc*` event that reaches the story root in the Actions panel.
  `parameters: { actions: { disable: true } }` turns this off, for example for an event that
  fires on each move of a drag.

```ts
import type { Meta, StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { defineComponents, IgcBadgeComponent } from 'igniteui-webcomponents';
import { orDefault } from './story.js';

defineComponents(IgcBadgeComponent);

const metadata: Meta<IgcBadgeComponent> = {
  title: 'Badge',
  component: 'igc-badge',
};

export default metadata;

type Story = StoryObj<IgcBadgeComponent>;

export const Default: Story = {
  parameters: {
    controls: {
      disable: false,
      include: ['variant', 'outlined'] satisfies (keyof IgcBadgeComponent)[],
    },
  },
  render: ({ variant, outlined }) => html`
    <igc-badge .variant=${orDefault(variant)} ?outlined=${outlined}>New</igc-badge>
  `,
};
```

## Verifying Your Work

| Command                        | What it does                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `npm run build:styles`         | Compiles SCSS into the generated `.css.ts` files                                                                    |
| `npm run check`                | Aliases, dependency rules, TypeScript, registration, public API, `spec.md` scenarios, MCP setup, helper tables      |
| `npm run check-spec-scenarios` | Fails when `spec.md` test scenarios or their TOC entries are out of step; lists the specs without an a11y audit     |
| `npm run lint`                 | oxlint, lit-analyzer, oxfmt and Stylelint                                                                           |
| `npm run format`               | Applies the oxlint and oxfmt fixes                                                                                  |
| `npm run test`                 | Builds the styles and runs the Web Test Runner suite with coverage                                                  |
| `npm run test:ssr`             | Builds the package and renders every tag through Lit SSR; fails when a render throws                                |
| `npm run test:cross-browser`   | Builds the styles and runs the specs of `web-test-runner.cross-browser.config.mjs` in Firefox and WebKit            |
| `npm run build:publish`        | Builds the package in `dist`, then writes and checks the single-theme aggregators                                   |
| `npm run cem`                  | Regenerates `custom-elements.json`                                                                                  |
| `npm run public-api:update`    | Rewrites `public-api.json` and `api-reference/` after a public API or JSDoc change                                  |
| `npm run mcp-setup:update`     | Rewrites the MCP setup blocks of the end-user skills from `scripts/templates/mcp/`                                  |
| `npm run storybook`            | Dev server with style and manifest watchers; writes the manifest first when it is missing                           |

Before you open a PR, run `npm run check`, `npm run lint` and `npm run test`.

## Changelog

For a new component or a bug fix, update the
[CHANGELOG](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/CHANGELOG.md).

## Resources

- [README.md](https://github.com/IgniteUI/igniteui-webcomponents/blob/master/README.md)
- Component specifications: `src/components/[component]/spec.md`, with the
  [splitter](../src/components/splitter/spec.md) as the reference
- [LLM Skills](../.agents/skills/README.md) for guided workflows
- [Lit](https://lit.dev/docs/), [MDN Web Components](https://developer.mozilla.org/en-US/docs/Web/Web_Components),
  [WCAG](https://www.w3.org/WAI/WCAG21/quickref/),
  [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)

## Checklist for New Components

The [create-new-component](../.agents/skills/create-new-component/SKILL.md#validation-checklist)
skill has the checklist for a new component.
