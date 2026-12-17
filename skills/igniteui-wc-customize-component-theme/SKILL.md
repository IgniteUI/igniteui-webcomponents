---
license: MIT
name: igniteui-wc-customize-component-theme
description: "Themes and styles Ignite UI Web Components (and igniteui-react) apps with the pre-built themes, CSS custom properties, optional Sass, and the igniteui-theming MCP server. WHEN TO USE: applying or switching a theme (Material, Fluent, Bootstrap, Indigo) or light and dark mode, creating a palette, restyling a component with design tokens or ::part, scoping a theme to a container, or changing size, spacing or roundness. WHEN NOT TO USE: building a view from a design image or a Figma file (use igniteui-wc-generate-from-image-design or igniteui-wc-figma-to-app, which include theming), or a grid that is unstyled in a shadow root (use igniteui-wc-grids)."
user-invocable: true
---

# Theme Ignite UI Web Components

Two approaches give the same result:

- **CSS custom properties** work in any project.
- **Sass** gives the full palette, typography and elevation API. Use it only when the project
  has Sass configured: a `.scss` entry file, `sass` in `devDependencies`, or a Sass plugin in
  the bundler.

Give CSS output by default, and Sass output only for a project with Sass.

## MCP Server

The Ignite UI Theming MCP server (`igniteui-theming`) generates the theme code. Call
`detect_platform` first. It reads `package.json` and returns the platform, for example
`webcomponents`. If the tool is not available:

1. Write the MCP configuration of the editor yourself, as
   [references/mcp-setup.md](references/mcp-setup.md) shows. As an alternative,
   `npx -y igniteui-cli ai-config` in the project root configures the theming and Ignite UI CLI
   servers in one step.
2. Tell the user that the server is configured, and that the editor must reload to start it.
3. Continue the theming work after the tools are available.

## Changes to Style Files

The user can have custom styles in a file that you change. Show the generated code as a diff
against the file, and write the file after the user approves the change.

## Pre-built Themes

The app imports one pre-built theme file in its entry point:

```typescript
import 'igniteui-webcomponents/themes/light/bootstrap.css';
```

| Design system | Light                                              | Dark                                              |
| ------------- | -------------------------------------------------- | ------------------------------------------------- |
| Material      | `igniteui-webcomponents/themes/light/material.css`  | `igniteui-webcomponents/themes/dark/material.css`  |
| Bootstrap     | `igniteui-webcomponents/themes/light/bootstrap.css` | `igniteui-webcomponents/themes/dark/bootstrap.css` |
| Fluent        | `igniteui-webcomponents/themes/light/fluent.css`    | `igniteui-webcomponents/themes/dark/fluent.css`    |
| Indigo        | `igniteui-webcomponents/themes/light/indigo.css`    | `igniteui-webcomponents/themes/dark/indigo.css`    |

The components contain the styles of all four design systems. An app that uses one design
system can bundle only its styles: see
[igniteui-wc-optimize-bundle-size](../igniteui-wc-optimize-bundle-size/SKILL.md#3-bundle-one-theme).

A theme has four parts:

| Part           | Description                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| **Palette**    | Color families `primary`, `secondary`, `surface`, `gray`, `info`, `success`, `warn` and `error`, each with shades 50 to 900 |
| **Typography** | The font family and the type scale                                                                       |
| **Elevations** | Box-shadow levels 0 to 24                                                                                |
| **Schema**     | The recipe of each component, which maps palette tokens to the CSS custom properties of the component    |

For the live reference of the palettes, the schemas and the preset palettes, call
`read_resource({ uri: "theming://platforms/webcomponents" })`. See
[MCP Tools and Resources](#mcp-tools-and-resources) for the other resources.

## Palette Colors

After the palette exists, each color in the style code of the app is a palette token:
component themes, custom CSS rules and inline styles. A token follows a palette change and a
switch between light and dark.

```css
.sidebar {
  background: var(--ig-surface-500);
  color: var(--ig-gray-900);
  border-right: 1px solid var(--ig-gray-200);
}

.accent-badge {
  background: var(--ig-secondary-500);
  color: var(--ig-secondary-500-contrast);
}

.hero-section {
  /* A semi-transparent primary overlay */
  background: hsl(from var(--ig-primary-500) h s l / 0.12);
}
```

The `get_color` tool returns the token for a color intent, such as
`var(--ig-primary-500)`.

A raw hex, RGB or HSL value is correct only in these places:

1. The seed colors of the palette: the `-500` overrides, the `palette()` call, or the inputs of
   `create_palette` and `create_theme`
2. A decorative value that must not change with the theme, such as a color of an SVG
   illustration

The shades go from 50 (lightest) to 900 (darkest) in each chromatic family, in light and in
dark themes. Only `gray` inverts in a dark theme.

## Custom Palette with CSS Custom Properties

Import a pre-built theme. Then override the `-500` shade of a color family. CSS relative color
syntax calculates the other shades from it:

```css
:root {
  --ig-primary-500: #1976d2;
  --ig-secondary-500: #ff9800;
}
```

## Custom Palette with Sass

The Sass API of Ignite UI Web Components is `@use 'igniteui-theming'` with separate mixins. It
does not use `igniteui-angular/theming`, and the Angular `core()` and `theme()` mixins do not
apply.

`create_theme` generates the palette, the typography and the elevations in one call:

```
create_theme({
  platform: "webcomponents",
  designSystem: "material",    // or "bootstrap", "fluent", "indigo"
  primaryColor: "#1976D2",
  secondaryColor: "#FF9800",
  surfaceColor: "#FAFAFA",
  variant: "light",
  fontFamily: "'Roboto', sans-serif",
  includeTypography: true,
  includeElevations: true
})
```

The surface color matches the variant: a light color for `light`, a dark color (for example
`#121212`) for `dark`. `create_theme` selects the dark schema for `variant: "dark"`.

When the typography and the elevations are already set, `create_palette` generates the palette
alone. `create_typography` and `create_elevations` generate the other parts alone.

## Component Themes

Each component has its own design tokens: the CSS custom properties that its theme reads.
Call `get_component_design_tokens` for the component before you theme it. Then set the tokens
with palette values:

```css
igc-avatar {
  --ig-avatar-background: var(--ig-primary-500);
  --ig-avatar-color: var(--ig-primary-500-contrast);
}
```

`create_component_theme` generates the same override. It gives Sass (`avatar-theme(...)` and
`@include tokens(...)`) by default. In a project without Sass, pass `output: "css"`:

```
create_component_theme({
  platform: "webcomponents",
  component: "avatar",
  tokens: { "background": "var(--ig-primary-500)", "color": "var(--ig-primary-500-contrast)" }
})
```

**Compound components.** Some components contain other components, and each inner component
has its own theme. For example, the date picker contains a calendar, a flat button and an
input group. Call `get_component_design_tokens` for the parent component, read the related
themes and the scope selectors in the response, and call `create_component_theme` for each
inner component with the selector of the parent. A composed component is the exception: its
response says "This is a composed component", and its theme derives the inner themes. Theme
only the parent. The grids (`grid`, `tree-grid`, `hierarchical-grid`, `pivot-grid` and
`grid-excel-style-filtering`) are composed. Grid Lite (`grid-lite`) is not: also theme its
`checkbox` and `chip`.

## Size, Spacing and Roundness

```
set_size({ size: "medium" })                              // global
set_size({ size: "small", component: "grid" })            // one component
set_spacing({ spacing: 0.75 })                            // compact, global
set_spacing({ spacing: 0.75, component: "grid" })         // one component
set_roundness({ radiusFactor: 0.5 })                      // global
set_roundness({ radiusFactor: 0.0 })                      // square
```

The three tools give CSS. Add `output: "sass"` for Sass. They set `--ig-size`, `--ig-spacing`
and `--ig-radius-factor`. A one-off override can set these properties on `:root` or on a
selector directly.

## Light and Dark Mode

- **CSS:** import the dark file of the same design system, for example
  `igniteui-webcomponents/themes/dark/bootstrap.css`. To switch at run time, load the theme
  file with a `<link>` element, and change its `href` between the light and the dark file of
  the same design system.
- **Sass:** call `create_theme` once with `variant: "light"` and once with `variant: "dark"`
  and a dark surface color. Put the dark `@include palette(...)` block in a selector such as
  `.dark-theme`, and toggle that class.

## Scoping a Theme to a Container

- **Palette:** set the `-500` overrides on a selector instead of `:root`. With Sass, put the
  `@include palette(...)` block that `create_palette` generates in the selector.

  ```css
  .admin-panel {
    --ig-primary-500: #6200ea;
  }
  ```

- **One component:** pass a `selector` to `create_component_theme`.
- **Another design system for a part of the page:** wrap the part in
  `<igc-theme-provider theme="material" variant="dark">`. Register the theme provider before
  the components in it. The provider changes the component styles only: set the palette of the
  part on the provider too.

## MCP Tools and Resources

| Tool                                         | Purpose                                                               |
| -------------------------------------------- | --------------------------------------------------------------------- |
| `detect_platform`                            | Always first: detects the platform from `package.json`                |
| `create_theme`                               | Sass palette, typography and elevations in one call                   |
| `create_palette`                             | The palette alone                                                     |
| `get_component_design_tokens`                | The valid token names of a component, before `create_component_theme` |
| `create_component_theme`                     | A component override, with `var(--ig-*)` token values                 |
| `set_size` / `set_spacing` / `set_roundness` | Size, spacing and roundness                                           |
| `get_color`                                  | The `var(--ig-<family>-<shade>)` token for a color intent             |

Read a resource with `read_resource({ uri: "<uri>" })`:

| URI                                 | Content                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `theming://platforms/webcomponents` | The palette families, the schemas, the variant rules and the presets     |
| `theming://presets/palettes`        | Preset palette colors                                                    |
| `theming://presets/typography`      | Typography presets                                                       |
| `theming://presets/elevations`      | Elevation shadow presets                                                 |
| `theming://guidance/colors/usage`   | Which shade to use for which purpose                                     |
| `theming://guidance/colors/roles`   | Which components use primary, secondary and surface                      |
| `theming://guidance/colors/rules`   | The surface and gray luminance rules of light and dark themes            |

The theming work is done when the app shows the chosen theme in each view, each color in the
style code of the app is a palette token or a seed color, and the user approved each change to
an existing style file.
