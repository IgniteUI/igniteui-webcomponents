---
license: MIT
name: igniteui-wc-optimize-bundle-size
description: "Makes the bundle of an app that uses Ignite UI Web Components smaller: register only the components that the app uses, load large components later, and bundle one theme. WHEN TO USE: the bundle is large or the app loads slowly, the user asks how to import components one at a time or ship only one of the four themes, or wants to lazy-load grids, charts, the dock manager or a dialog. WHEN NOT TO USE: the first setup of the packages (use igniteui-wc-integrate-with-framework), or slow rendering at run time."
user-invocable: true
---

# Optimize Bundle Size

Do the steps in order. Each step ends with a check. Measure before the first change and after
the last one, because the effect depends on the components and the bundler of the app.

## 1. Measure the Baseline

Build the app for production and record the size of each output chunk. To see what a chunk
contains, add the analyzer of the bundler:

| Bundler        | Analyzer                                                                                         |
| -------------- | ------------------------------------------------------------------------------------------------ |
| Vite or Rollup | [rollup-plugin-visualizer](https://www.npmjs.com/package/rollup-plugin-visualizer): `visualizer()` in `plugins` |
| webpack        | [webpack-bundle-analyzer](https://www.npmjs.com/package/webpack-bundle-analyzer): `BundleAnalyzerPlugin` in `plugins` |
| Other          | [source-map-explorer](https://www.npmjs.com/package/source-map-explorer) on the built files and their source maps |

The step is done when you have the size of each chunk of a production build.

## 2. Register Only the Components That the App Uses

List the tags in the source of the app:

```bash
grep -rohE "igc-[a-z-]+" src/ | sort -u
```

Replace `defineAllComponents()` with `defineComponents()` and the components of that list.
Import them from the package root with named imports:

```typescript
// Registers every component of the library
import { defineAllComponents } from 'igniteui-webcomponents';
defineAllComponents();

// Registers only these components, and the components that they render
import {
  defineComponents,
  IgcButtonComponent,
  IgcCardComponent,
  IgcInputComponent,
} from 'igniteui-webcomponents';
defineComponents(IgcButtonComponent, IgcCardComponent, IgcInputComponent);
```

- A component registers the components that it renders. For example, the tree registers the
  tree item.
- Remove the import of each component that the app does not render.
- **React with `igniteui-react`:** import only the `Igr` components that the app renders. Each
  one registers its element when its module loads, so the app does not call
  `defineComponents`.
- **Premium grids:** register only the grid type that the app uses, for example
  `IgcGridComponent.register()`. Import `grids/combined.js` only when the app uses every
  premium grid type. See [`igniteui-wc-grids`](../igniteui-wc-grids/SKILL.md).

The step is done when the app has no `defineAllComponents()` call, each registered component
is in the tag list, and each view renders. An element that is not registered renders as an
empty inline box, and the console shows no error.

## 3. Bundle One Theme

Each component ships the styles of all four themes (Material, Bootstrap, Indigo and Fluent)
and applies the active one. If the app uses only one theme, set the `igc-theme-<name>`
condition in the bundler. Then the bundle contains only the component styles of that theme,
light and dark, and is approximately 15–17% smaller after gzip.

```typescript
// vite.config.ts
import { defaultClientConditions, defineConfig } from 'vite';

export default defineConfig({
  resolve: { conditions: ['igc-theme-bootstrap', ...defaultClientConditions] },
});
```

| Tool          | Setting                                                                                                                                                                               |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Vite          | `resolve: { conditions: ['igc-theme-bootstrap', ...defaultClientConditions] }`, with `defaultClientConditions` imported from `vite`. For SSR, also set `ssr.resolve.conditions` with `defaultServerConditions`. |
| webpack       | `resolve: { conditionNames: ['igc-theme-bootstrap', '...'] }`                                                                                                                         |
| esbuild       | `conditions: ['igc-theme-bootstrap']`                                                                                                                                                 |
| Rollup        | `nodeResolve({ exportConditions: ['igc-theme-bootstrap'] })`                                                                                                                          |
| Node.js (SSR) | `node --conditions=igc-theme-bootstrap server.js`                                                                                                                                     |

- The conditions are `igc-theme-material`, `igc-theme-bootstrap`, `igc-theme-indigo` and
  `igc-theme-fluent`. Set only one.
- Use the condition only if the app does not call `configureTheme()` with another theme. A
  theme that is not in the bundle gives only the structural styles.
- The app still loads the global theme CSS, for example
  `igniteui-webcomponents/themes/light/bootstrap.css`.
- `igniteui-react` uses `igniteui-webcomponents`, so the same condition applies.

The step is done when the bundler config has one condition and the app still shows its theme.

## 4. Load Large Components Later

A component that the first view does not show, such as a dialog, a chart, a grid or the dock
manager on another route, can load in a separate chunk. Put its imports and its registration
in a module of the app, with static named imports. Then load that module with `import()`:

```typescript
// dialog-setup.ts
import { defineComponents, IgcDialogComponent } from 'igniteui-webcomponents';

defineComponents(IgcDialogComponent);
```

```typescript
// main.ts
async function openDialog() {
  await import('./dialog-setup.js');
  const dialog = document.createElement('igc-dialog');
  // ...
}
```

Load the module of the app, not the package. An `import('igniteui-webcomponents')` does not
make a smaller first chunk: Vite puts the component in the main chunk, and esbuild loads all
the components of the library with the first view.

- **React with `igniteui-react`:** put the lazy component in its own module, with a static
  import of its `Igr` component, and load that module with `lazy()`:

  ```tsx
  // DialogContent.tsx
  import { IgrDialog } from 'igniteui-react';

  export default function DialogContent() {
    return (
      <IgrDialog open>
        <h2>Dialog Content</h2>
      </IgrDialog>
    );
  }
  ```

  ```tsx
  // MyComponent.tsx
  import { lazy, Suspense, useState } from 'react';

  const DialogContent = lazy(() => import('./DialogContent'));

  function MyComponent() {
    const [showDialog, setShowDialog] = useState(false);

    return (
      <>
        <button onClick={() => setShowDialog(true)}>Open Dialog</button>
        {showDialog && (
          <Suspense fallback={<div>Loading...</div>}>
            <DialogContent />
          </Suspense>
        )}
      </>
    );
  }
  ```

- **A route:** put the imports and the registration in the module of the route, and let the
  router load it later (`lazy()` with React Router, `() => import('./views/Dashboard.vue')` in
  Vue Router, `loadComponent` in Angular).
- **esbuild, and the Angular CLI that uses it,** keeps the components of the package in a
  chunk that the first view loads, also with this pattern. Measure the chunks before you keep
  the change.

The step is done when the analyzer shows the component in a chunk that the first view does not
load.

## 5. Measure Again

Build the app for production again and compare each chunk with the baseline of step 1. Keep a
change only if the first view loads less code. If the bundle is still large, open the analyzer
and look for:

- a second copy of a package, such as `lit`, in two versions
- a `defineAllComponents()` call or an `import 'igniteui-webcomponents-grids/grids/combined.js'`
  in a dependency or a shared module
- an `import()` of a package root

The skill is done when the production build is smaller than the baseline and each view still
renders.
