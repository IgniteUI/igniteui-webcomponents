---
license: MIT
name: igniteui-wc-integrate-with-framework
description: "Installs Ignite UI Web Components and sets them up in a React, Angular, Vue 3, Lit or plain HTML app: the package, the registration, the theme import, and the binding of properties and events. WHEN TO USE: adding Ignite UI Web Components or igniteui-react to a project, creating an app with them, fixing an 'unknown element' or registration error, or configuring templates, events or forms for a framework. WHEN NOT TO USE: making the bundle smaller (use igniteui-wc-optimize-bundle-size), or a project that uses the native Ignite UI for Angular or Blazor packages."
user-invocable: true
---

# Integrate with Framework

Choose the package, identify the framework, then follow the reference of that framework.

## 1. Choose the Package

| Component family      | Package                                                                                       |
| --------------------- | --------------------------------------------------------------------------------------------- |
| General UI components | `igniteui-webcomponents` (in React: `igniteui-react`)                                         |
| Advanced grids        | `igniteui-webcomponents-grids` (trial) or `@infragistics/igniteui-webcomponents-grids` (licensed) |
| Grid Lite             | `igniteui-grid-lite`                                                                          |
| Dock Manager          | `igniteui-dockmanager` (trial) or `@infragistics/igniteui-dockmanager` (licensed)             |
| Charts                | `igniteui-webcomponents-charts` (trial) or `@infragistics/igniteui-webcomponents-charts` (licensed) |

If the request says only "grid", choose by the features: editing, paging, summaries, grouping,
hierarchical data or a pivot table need `igniteui-webcomponents-grids`. A lightweight table
with sorting and filtering uses `igniteui-grid-lite`. For the grid setup, follow
[`igniteui-wc-grids`](../igniteui-wc-grids/SKILL.md).

When `package.json` does not list the package, install it first. A package that is not in
`package.json` yet is still a valid choice.

## 2. Identify the Framework

Read `package.json` and the entry point. Use the first row that matches:

| Signal                                                                    | Framework                      | Reference                                  |
| ------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------ |
| `react` or `react-dom` in the dependencies, `.tsx` / `.jsx` files         | React                          | [react.md](./references/react.md)          |
| `@angular/core` in the dependencies, or an `angular.json` file            | Angular                        | [angular.md](./references/angular.md)      |
| `vue` in the dependencies, or `.vue` files                                | Vue 3                          | [vue.md](./references/vue.md)              |
| `lit` in the dependencies, plain `.html` files, or no framework           | Vanilla JS / HTML / LitElement | [vanilla-js.md](./references/vanilla-js.md) |

If no row matches, or the user did not say which app to change, ask: "Which framework does the
app use: React, Angular, Vue 3, LitElement, or plain JavaScript and HTML?"

## 3. Follow the Reference

Read the reference of the framework in full, then do its steps: install, import a theme,
register the components, and bind properties and events. A Lit app that renders a premium
grid in a shadow root also needs the grid theme in that root: see
[`igniteui-wc-grids`](../igniteui-wc-grids/SKILL.md#shadow-dom).

The integration is done when the app builds, each `igc-` element (or `Igr` component) renders
with the theme styles, and the console shows no error about an unknown element.
