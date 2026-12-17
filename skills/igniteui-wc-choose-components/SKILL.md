---
license: MIT
name: igniteui-wc-choose-components
description: "Chooses the Ignite UI Web Components for a UI requirement, names their packages (igniteui-webcomponents, grids, charts, dock manager, igniteui-react), and links their docs and API references. WHEN TO USE: the user asks which component or package fits a UI pattern or a screen (form, table, dashboard, navigation, chat), wants the component list for a screen, or compares two options such as Grid Lite and the premium grid. WHEN NOT TO USE: building a view from a design image or a Figma file (use igniteui-wc-generate-from-image-design or igniteui-wc-figma-to-app), or setting up a grid (use igniteui-wc-grids)."
user-invocable: true
---

# Choose the Right Ignite UI Components

## MCP Server

The Ignite UI CLI MCP server (`igniteui-cli`) has the live component catalogue and the docs.
Call `list_components({ framework: "webcomponents" })` first. If the tool is not available:

1. Write the MCP configuration of the editor yourself, as
   [reference/mcp-setup.md](./reference/mcp-setup.md) shows. As an alternative,
   `npx -y igniteui-cli ai-config` in the project root configures the Ignite UI CLI and
   theming servers in one step.
2. Tell the user that the server is configured, and that the editor must reload to start it.
3. Until the tools are available, answer from the tables of this skill, and say that the doc
   names are not checked.

## Available Packages

| Component family      | License    | Trial install                                                          | Licensed install                                                                          |
| --------------------- | ---------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| General UI components | MIT        | `npm install igniteui-webcomponents`                                   | (same)                                                                                    |
| Advanced grids        | Commercial | `npm install igniteui-webcomponents-grids`                             | `npm install @infragistics/igniteui-webcomponents-grids`                                  |
| Grid Lite             | MIT        | `npm install igniteui-grid-lite`                                       | (same)                                                                                    |
| Dock Manager          | Commercial | `npm install igniteui-dockmanager`                                     | `npm install @infragistics/igniteui-dockmanager`                                          |
| Charts                | Commercial | `npm install igniteui-webcomponents-core igniteui-webcomponents-charts` | `npm install @infragistics/igniteui-webcomponents-core @infragistics/igniteui-webcomponents-charts` |

A React app uses [`igniteui-react`](https://www.npmjs.com/package/igniteui-react), which
wraps the general UI components as `Igr` components.

If the request says only "grid", choose by the features: editing, paging, summaries, grouping,
hierarchical data or a pivot table need the advanced grids. A lightweight table with sorting
and filtering uses Grid Lite. To set up the grid, follow
[`igniteui-wc-grids`](../igniteui-wc-grids/SKILL.md).

A package that is not in `package.json` yet is still a valid choice. Name it in the install
steps.

## Component Catalogue by UI Pattern

`list_components` is the live catalogue: it returns each doc name, a summary and the premium
status. Use `filter` to limit the result (`"input"`, `"grid"`, `"chart"`, `"nav"`, `"date"`):

```
list_components({ framework: "webcomponents", filter: "<keyword>" })
```

The tables below route the most common UI patterns. The tags and the packages are stable.

### Inputs & Forms

All inputs are form-associated and work with a native `<form>`.

| UI Need                                     | Component           | Tag                                 |
| ------------------------------------------- | ------------------- | ----------------------------------- |
| Text field / text input                     | Input               | `<igc-input>`                       |
| Multi-line text                             | Textarea            | `<igc-textarea>`                    |
| Checkbox                                    | Checkbox            | `<igc-checkbox>`                    |
| On/off toggle                               | Switch              | `<igc-switch>`                      |
| Single choice from a list                   | Radio / Radio Group | `<igc-radio>` / `<igc-radio-group>` |
| Star / score rating                         | Rating              | `<igc-rating>`                      |
| Formatted / masked text input               | Mask Input          | `<igc-mask-input>`                  |
| Date and time input                         | Date Time Input     | `<igc-date-time-input>`             |
| File upload                                 | File Input          | `<igc-file-input>`                  |
| Simple dropdown / select                    | Select              | `<igc-select>`                      |
| Searchable dropdown, single or multi-select | Combo               | `<igc-combo>`                       |
| Grouped toggle buttons                      | Button Group        | `<igc-button-group>`                |
| Range / numeric slider                      | Slider              | `<igc-slider>`                      |
| Range slider (two handles)                  | Range Slider        | `<igc-range-slider>`                |
| Color selection                             | Color Picker        | `<igc-color-picker>`                |

### Buttons & Actions

| UI Need                     | Component   | Tag                 |
| --------------------------- | ----------- | ------------------- |
| Standard clickable button   | Button      | `<igc-button>`      |
| Icon-only button            | Icon Button | `<igc-icon-button>` |
| Click ripple effect         | Ripple      | `<igc-ripple>`      |
| Removable tag / filter chip | Chip        | `<igc-chip>`        |

### Scheduling & Date Pickers

| UI Need                      | Component         | Tag                       |
| ---------------------------- | ----------------- | ------------------------- |
| Full calendar view           | Calendar          | `<igc-calendar>`          |
| Date picker (popup calendar) | Date Picker       | `<igc-date-picker>`       |
| Date range selection         | Date Range Picker | `<igc-date-range-picker>` |

### Notifications & Feedback

| UI Need                                        | Component | Tag              |
| ---------------------------------------------- | --------- | ---------------- |
| Brief auto-dismiss notification                | Toast     | `<igc-toast>`    |
| Actionable dismissible notification bar        | Snackbar  | `<igc-snackbar>` |
| Persistent status banner (e.g. warning, error) | Banner    | `<igc-banner>`   |
| Modal confirmation or content dialog           | Dialog    | `<igc-dialog>`   |
| Tooltip on hover                               | Tooltip   | `<igc-tooltip>`  |
| Small count / status indicator                 | Badge     | `<igc-badge>`    |

### Progress Indicators

| UI Need                     | Component         | Tag                       |
| --------------------------- | ----------------- | ------------------------- |
| Horizontal progress bar     | Linear Progress   | `<igc-linear-progress>`   |
| Circular / spinner progress | Circular Progress | `<igc-circular-progress>` |

### Layouts & Containers

| UI Need                                    | Component       | Tag                     |
| ------------------------------------------ | --------------- | ----------------------- |
| Generic content card                       | Card            | `<igc-card>`            |
| User avatar / profile image                | Avatar          | `<igc-avatar>`          |
| Icon display                               | Icon            | `<igc-icon>`            |
| Horizontal or vertical divider line        | Divider         | `<igc-divider>`         |
| Collapsible section                        | Expansion Panel | `<igc-expansion-panel>` |
| Multiple collapsible sections (accordion)  | Accordion       | `<igc-accordion>`       |
| Tabbed content panels                      | Tabs            | `<igc-tabs>`            |
| Image / content slideshow                  | Carousel        | `<igc-carousel>`        |
| Multi-step wizard / onboarding flow        | Stepper         | `<igc-stepper>`         |
| Resizable side-by-side or stacked panes    | Splitter        | `<igc-splitter>`        |
| Resizable, draggable dashboard tiles       | Tile Manager    | `<igc-tile-manager>`    |
| IDE-style docking / floating panels        | Dock Manager    | `<igc-dockmanager>`     |
| Another theme for one part of the page     | Theme Provider  | `<igc-theme-provider>`  |

### Navigation

| UI Need                         | Component         | Tag                 |
| ------------------------------- | ----------------- | ------------------- |
| Top application bar / toolbar   | Navbar            | `<igc-navbar>`      |
| Side navigation drawer          | Navigation Drawer | `<igc-nav-drawer>`  |
| Breadcrumb trail                | Breadcrumbs       | `<igc-breadcrumbs>` |
| Context menu / actions dropdown | Drop Down         | `<igc-dropdown>`    |

### Lists & Data Display

| UI Need                                | Component         | Tag                       |
| -------------------------------------- | ----------------- | ------------------------- |
| Simple scrollable list                 | List              | `<igc-list>`              |
| Long or unbounded list (virtualized)   | Virtual Scroll    | `<igc-virtual-scroll>`    |
| Hierarchical / tree data               | Tree              | `<igc-tree>`              |
| Search matches highlighted in text     | Highlight         | `<igc-highlight>`         |
| QR code                                | QR Code           | `<igc-qr-code>`           |
| Tabular data (MIT, lightweight)        | Grid Lite         | `<igc-grid-lite>`         |
| Full-featured tabular data grid        | Data Grid         | `<igc-grid>`              |
| Nested / master-detail grid            | Hierarchical Grid | `<igc-hierarchical-grid>` |
| Parent-child relational tree grid      | Tree Grid         | `<igc-tree-grid>`         |
| Cross-tabulation / BI pivot table      | Pivot Grid        | `<igc-pivot-grid>`        |

### Charting & Visualization

The charts are in the commercial `igniteui-webcomponents-charts` package. Use
`IgcCategoryChartComponent` or `IgcFinancialChartComponent` for simple domain charts, and
`IgcDataChartComponent` for mixed series, numeric or time axes, scatter and polar charts. Call
`list_components({ framework: "webcomponents", filter: "chart" })` for the full list, and
`get_doc` for the chart type before you write code.

| UI Need                                           | Component       | Tag                      |
| ------------------------------------------------- | --------------- | ------------------------ |
| Column / Line / Area / Spline / Step charts       | Category Chart  | `<igc-category-chart>`   |
| Pie chart                                         | Pie Chart       | `<igc-pie-chart>`        |
| Doughnut chart                                    | Doughnut Chart  | `<igc-doughnut-chart>`   |
| Financial / stock chart (OHLC, candlestick)       | Financial Chart | `<igc-financial-chart>`  |
| Bar / Scatter / Bubble / Polar / Composite charts | Data Chart      | `<igc-data-chart>`       |
| Sparkline (inline mini-chart)                     | Sparkline       | `<igc-sparkline>`        |
| Treemap                                           | Treemap         | `<igc-treemap>`          |

### Conversational / AI

| UI Need                            | Component | Tag          |
| ---------------------------------- | --------- | ------------ |
| Chat / AI assistant message thread | Chat      | `<igc-chat>` |

## Steps

### 1. Identify the UI patterns

Divide the UI into atomic patterns. For example:

- "A booking form": date range picker, text inputs, select, button
- "An admin dashboard": navbar, nav drawer, cards, data grid, charts
- "A settings page": tabs or accordion, switch, input, select, button

### 2. Map each pattern to a component

Use the catalogue tables. When two components fit, use this table:

| If the user needs…                                | Prefer…           | Over…                  |
| ------------------------------------------------- | ----------------- | ---------------------- |
| Simple static list                                | `<igc-list>`      | Data Grid              |
| Basic dropdown                                    | `<igc-select>`    | `<igc-combo>`          |
| Searchable or multi-select dropdown               | `<igc-combo>`     | `<igc-select>`         |
| Tabular data with basic display and functionality | Grid Lite         | Data Grid (commercial) |
| Tabular data, advanced features needed            | Data Grid         | Grid Lite              |
| Single dismissible message                        | Toast             | Snackbar               |
| Message requiring user action                     | Snackbar          | Toast                  |
| Collapsible single section                        | Expansion Panel   | Accordion              |
| Multiple collapsible sections                     | Accordion         | Expansion Panel        |
| Stepped wizard UI                                 | Stepper           | Tabs                   |
| Content tabs / view switching                     | Tabs              | Stepper                |

If no component fits, search with `search_docs` (step 3), or combine two components, for
example a card with a list.

### 3. Look up the docs

The tools use different data sources:

- **Usage, HTML examples, slots:** `get_doc` returns the topic page of the component. Use the
  doc `name` that `list_components` returns, not the tag name:
  ```
  get_doc({ framework: "webcomponents", name: "<doc-name>" })
  ```
- **Every property, method and event:** `get_api_reference` returns the class API, which the
  topic page does not list in full. If you do not know the class name (for example,
  `IgcCarouselComponent`), call `search_api` first:
  ```
  search_api({ platform: "webcomponents", query: "<component keyword>" })
  get_api_reference({ platform: "webcomponents", component: "<ClassName>" })
  ```
- **A feature question** (for example, "how does combo filtering work"):
  ```
  search_docs({ framework: "webcomponents", query: "<feature keyword>" })
  ```

### 4. Give a starter snippet

Give the registration and the markup of the chosen components. For example, an admin
dashboard shell:

```typescript
import {
  defineComponents,
  IgcNavbarComponent,
  IgcNavDrawerComponent,
  IgcCardComponent,
  IgcButtonComponent,
} from 'igniteui-webcomponents';

defineComponents(IgcNavbarComponent, IgcNavDrawerComponent, IgcCardComponent, IgcButtonComponent);
```

```html
<igc-navbar><h1>My Dashboard</h1></igc-navbar>
<igc-nav-drawer>
  <igc-nav-drawer-item><span slot="content">Home</span></igc-nav-drawer-item>
</igc-nav-drawer>
<igc-card>
  <igc-card-header><h3 slot="title">Summary</h3></igc-card-header>
  <igc-card-content>Content goes here</igc-card-content>
</igc-card>
```

For the setup in a framework, follow
[`igniteui-wc-integrate-with-framework`](../igniteui-wc-integrate-with-framework/SKILL.md).

The answer is done when each UI pattern of the request has a component, its tag, its package,
and its doc name from `list_components` (or a note that the MCP server is not available).

## Licensing

For the commercial packages, see
[the product page](https://www.infragistics.com/products/ignite-ui-web-components) or contact
[Infragistics sales](https://www.infragistics.com/about-us/contact-us).
