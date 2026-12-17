---
license: MIT
name: igniteui-wc-migrate-grid-lite-to-premium
description: "Migrates an app from Grid Lite (igniteui-grid-lite, igc-grid-lite) to the premium Data Grid (igniteui-webcomponents-grids, igc-grid): imports, tags, properties, templates, events, sorting, filtering and remote data. WHEN TO USE: upgrading from Grid Lite, or adding to a Grid Lite table a feature that it does not have, such as editing, selection, paging, grouping, summaries or export. WHEN NOT TO USE: a new grid (use igniteui-wc-grids), or a move between other grid types (Tree Grid, Hierarchical Grid, Pivot Grid)."
user-invocable: true
---

# Migrate from Grid Lite to Premium Data Grid (Web Components)

Grid Lite (`igniteui-grid-lite`, MIT, `<igc-grid-lite>`) displays data, with sorting and filtering. The premium Data Grid (`igniteui-webcomponents-grids`, commercial, `<igc-grid>`) adds editing, row adding and deleting, selection, paging, grouping, summaries, column pinning and moving, master-detail rows, Excel and CSV export, the toolbar, state persistence, advanced filtering, the action strip, row drag, clipboard support and cell merging. The migration target is always `IgcGridComponent` (`<igc-grid>`).

## Before You Write Code

1. Read the Grid Lite code of the app: the column configuration, the cell templates, the data binding, and each use of `dataPipelineConfiguration`.
2. Map each use to the tables of Steps 3 to 9. When an API detail is not in this skill, read it with `get_api_reference({ platform: "webcomponents", component: "<ClassName>" })` or `get_doc({ framework: "webcomponents", name: "<doc-name>" })` of the Ignite UI CLI MCP server. Grid APIs change between versions, so write the code from these sources.

---

## Step 1 - Install / Verify the Premium Package

Grid Lite uses the separate `igniteui-grid-lite` npm package. The Premium Grid is in the `igniteui-webcomponents-grids` package (or `@infragistics/igniteui-webcomponents-grids` for licensed builds).

> **AGENT INSTRUCTION:** Check `package.json` to find which package variant is installed. If only `igniteui-grid-lite` is present, the user must install the premium package.

```bash
# Remove Grid Lite
npm uninstall igniteui-grid-lite

# Trial package (shows a watermark)
npm install igniteui-webcomponents-grids

# OR licensed package (requires private registry)
npm install @infragistics/igniteui-webcomponents-grids
```

## Step 2 - Update Imports and Registration

**Before (Grid Lite):**

```typescript
import { IgcGridLite, IgcGridLiteColumn } from 'igniteui-grid-lite';
import type { BaseIgcCellContext } from 'igniteui-grid-lite';
import 'igniteui-webcomponents/themes/light/bootstrap.css';
```

**After (Premium Grid):**

```typescript
// Registers <igc-grid>. Import 'igniteui-webcomponents-grids/grids/combined.js' instead
// only when the app uses every premium grid type.
import { IgcGridComponent } from 'igniteui-webcomponents-grids';
IgcGridComponent.register();

// Type imports
import type {
  IgcColumnComponent,
  IgcCellTemplateContext,
  IgcColumnTemplateContext,
  IgcSortingEventArgs,
  IgcFilteringEventArgs,
  IgcRowSelectionEventArgs,
  IgcSortingExpression,
} from 'igniteui-webcomponents-grids';

// Value imports
import {
  SortingDirection,
  IgcStringFilteringOperand,
  IgcNumberFilteringOperand,
  IgcBooleanFilteringOperand,
  IgcDateFilteringOperand,
  IgcFilteringExpressionsTree,
  FilteringLogic,
  IgcNoopSortingStrategy,
  IgcNoopFilteringStrategy,
} from 'igniteui-webcomponents-grids';

// Themes: the base theme and the grid theme, of the same design system and variant
import 'igniteui-webcomponents/themes/light/material.css';
import 'igniteui-webcomponents-grids/grids/themes/light/material.css';
```

The grid theme styles only the document. When the grid renders in a shadow root, for example in a Lit component, inject the grid theme into that root as [Shadow DOM](../igniteui-wc-grids/SKILL.md#shadow-dom) in `igniteui-wc-grids` shows.

## Step 3 - Update HTML Tags

| Grid Lite | Premium Grid |
|---|---|
| `<igc-grid-lite>` | `<igc-grid>` |
| `<igc-grid-lite-column>` | `<igc-column>` |
| Bare boolean attrs (`sortable`, `filterable`, `hidden`) | Quoted values (`sortable="true"`, `filterable="true"`, `hidden="true"`) |
| No grid-level filter toggle | `allow-filtering="true"` required on `<igc-grid>` |
| No height requirement | A resolved height for row virtualization: `height="100%"` in a container with a height |

**Before:**

```html
<igc-grid-lite id="grid" auto-generate>
  <igc-grid-lite-column field="name" sortable filterable resizable></igc-grid-lite-column>
  <igc-grid-lite-column field="price" data-type="number" sortable></igc-grid-lite-column>
</igc-grid-lite>
```

**After:**

```html
<!-- height="100%" fills a container that has a height; row virtualization needs it -->
<igc-grid id="grid" auto-generate="true" allow-filtering="true" height="100%">
  <igc-column field="name" sortable="true" filterable="true" resizable="true"></igc-column>
  <igc-column field="price" data-type="number" sortable="true"></igc-column>
</igc-grid>
```

For the container layout, see [Fluid Layout](../igniteui-wc-grids/SKILL.md#fluid-layout) in `igniteui-wc-grids`.

## Step 4 - Update TypeScript References

```typescript
// Before
const grid   = document.getElementById('grid') as IgcGridLite;
const column = document.querySelector('igc-grid-lite-column[field="name"]') as IgcGridLiteColumn;

// After
const grid   = document.getElementById('grid') as IgcGridComponent;
const column = document.querySelector('igc-column[field="name"]') as IgcColumnComponent;

// grid.data = myArray  - unchanged
```

## Step 5 - Migrate Column Properties

| Grid Lite Property | Premium Grid Property | Notes |
|---|---|---|
| `field` | `field` | Unchanged |
| `header` | `header` | Unchanged |
| `width` | `width` | Unchanged |
| `hidden` | `hidden` | Unchanged |
| `resizable` | `resizable` | Unchanged |
| `sortable` | `sortable` | Unchanged |
| `filterable` | `filterable` | Unchanged |
| `dataType` | `dataType` | Premium adds `dateTime`, `time`, `currency`, `percent` |
| `filteringCaseSensitive` | `filteringIgnoreCase` | **Logic inverted** - `true` becomes `false` |
| `sortingCaseSensitive` | `sortingIgnoreCase` | **Logic inverted** - `true` becomes `false` |
| `sortConfiguration: { comparer }` | `sortStrategy` | Object with a `sort(...)` method (see below) - no base class to extend |
| _(none)_ | `editable`, `pinned`, `groupable`, `hasSummary`, `disableHiding`, `disablePinning`, `selectable`, `searchable`, `formatter`, `minWidth`, `maxWidth` | Premium-only |

**Custom sort strategy migration:**

The Premium Grid does not export a base class for sort strategies. It exports `IgcSortingStrategy`
as a type only, and the built-in default strategy is internal. A column's `sortStrategy` can be any object that has this method:

```typescript
sort(data: any[], fieldName: string, dir: SortingDirection, ignoreCase: boolean,
     valueResolver: (record: any, fieldName: string, isDate?: boolean, isTime?: boolean) => any): any[]
```

The method receives the full data array and returns it sorted. Read cell values through
`valueResolver`, not through `record[fieldName]`. This makes sure that nested fields (for example,
`address.city`) and date/time columns work.

```typescript
// Before (Grid Lite) - function comparer on column
column.sortConfiguration = { comparer: (a, b) => a.length - b.length };

// After (Premium Grid) - object implementing sort()
import { SortingDirection } from 'igniteui-webcomponents-grids';

class LengthSort {
  sort(data: any[], fieldName: string, dir: SortingDirection, _ignoreCase: boolean,
       valueResolver: (record: any, fieldName: string, isDate?: boolean, isTime?: boolean) => any) {
    const factor = dir === SortingDirection.Desc ? -1 : 1;
    const len = (record: any) => String(valueResolver(record, fieldName) ?? '').length;
    return [...data].sort((a, b) => factor * (len(a) - len(b)));
  }
}
column.sortStrategy = new LengthSort();
```

## Step 6 - Migrate Cell and Header Templates

| Aspect | Grid Lite | Premium Grid |
|---|---|---|
| Cell template property | `column.cellTemplate` | `column.bodyTemplate` |
| Cell context type | `BaseIgcCellContext` | `IgcCellTemplateContext` |
| Cell value | `ctx.value` | `ctx.implicit` |
| Row data | `ctx.row` | `ctx.cell.row.data` |
| Header template | no params | `IgcColumnTemplateContext` param |

**Cell template migration:**

```typescript
// Before (Grid Lite)
column.cellTemplate = (ctx) => html`<span class=${ctx.value}>${ctx.value}</span>`;

// After (Premium Grid)
column.bodyTemplate = (ctx: IgcCellTemplateContext) =>
  html`<span class=${ctx.implicit}>${ctx.implicit}</span>`;
```

**Header template migration:**

```typescript
// Before (Grid Lite) - no parameters
column.headerTemplate = () => html`<strong>Name</strong>`;

// After (Premium Grid) - receives IgcColumnTemplateContext
column.headerTemplate = (ctx: IgcColumnTemplateContext) =>
  html`<strong>${ctx.column.header ?? ctx.column.field}</strong>`;
```

## Step 7 - Migrate Remote Data Operations

Grid Lite uses `dataPipelineConfiguration` (async callbacks). The Premium Grid uses **noop strategies + events**.

**Before (Grid Lite):**

```typescript
grid.dataPipelineConfiguration = {
  sort:   async ({ grid }) => dataService.sortRemote(grid.sortingExpressions),
  filter: async ({ grid }) => dataService.filterRemote(grid.filterExpressions),
};
```

**After (Premium Grid):**

```typescript
const grid = document.getElementById('grid') as IgcGridComponent;

// Disable built-in sort/filter so the grid does not process data locally
grid.sortStrategy   = IgcNoopSortingStrategy.instance();
grid.filterStrategy = IgcNoopFilteringStrategy.instance();

// React to done events and reload data from the server
grid.addEventListener('sortingDone', async () => {
  grid.data = await dataService.sortRemote(grid.sortingExpressions);
});

grid.addEventListener('filteringDone', async () => {
  grid.data = await dataService.filterRemote(grid.filteringExpressionsTree);
});
```

## Step 8 - Migrate Sort / Filter Events

| Grid Lite Event | Premium Grid Event | Notes |
|---|---|---|
| `sorting` | `sorting` | Same name - both cancellable (`e.detail.cancel = true`) |
| `sorted` | `sortingDone` | Name changed - `CustomEvent<IgcSortingExpression[]>` |
| `filtering` | `filtering` | Same name - both cancellable |
| `filtered` | `filteringDone` | Name changed - `CustomEvent<IgcFilteringExpressionsTree>` |

```typescript
// Cancel a sort before it applies
grid.addEventListener('sorting', (e: CustomEvent<IgcSortingEventArgs>) => {
  e.detail.cancel = true;
});

// React after sort completes
grid.addEventListener('sortingDone', (e: CustomEvent<IgcSortingExpression[]>) => {
  console.log('Sorted by', e.detail);
});

// Cancel a filter before it applies
grid.addEventListener('filtering', (e: CustomEvent<IgcFilteringEventArgs>) => {
  e.detail.cancel = true;
});

// React after filter completes
grid.addEventListener('filteringDone', (e: CustomEvent<IgcFilteringExpressionsTree>) => {
  console.log('Filter tree', e.detail);
});
```

## Step 9 - Migrate Programmatic Sort / Filter API

**Grid Lite API:**

```typescript
grid.sort({ key: 'name', direction: 'ascending' });
grid.filter({ key: 'age', condition: 'greaterThan', searchTerm: 21 });
grid.clearSort();
grid.clearFilter();
```

**Premium Grid API:**

```typescript
import { SortingDirection, IgcNumberFilteringOperand } from 'igniteui-webcomponents-grids';

// Sorting - fieldName + SortingDirection enum (Asc = 1, Desc = 2, None = 0)
grid.sort([{ fieldName: 'name', dir: SortingDirection.Asc, ignoreCase: true }]);
grid.clearSort('name');   // clear one column
grid.clearSort();           // clear all

// Filtering - positional arguments with typed operand instances
grid.filter('age', 21, IgcNumberFilteringOperand.instance().condition('greaterThan'), true);
grid.clearFilter('age');   // clear one column
grid.clearFilter();          // clear all

// Multi-column filtering via expression tree
const tree = new IgcFilteringExpressionsTree(FilteringLogic.And);
tree.filteringOperands.push({
  fieldName: 'age',
  condition: IgcNumberFilteringOperand.instance().condition('greaterThan'),
  searchVal: 21,
  ignoreCase: true,
});
grid.filteringExpressionsTree = tree;
```

**Key expression shape changes:**

| Aspect | Grid Lite | Premium Grid |
|---|---|---|
| Sort target field | `key` | `fieldName` |
| Sort direction | `direction: 'ascending'` (string) | `dir: SortingDirection.Asc` (enum) |
| Filter target field | `key` | `fieldName` |
| Filter search value | `searchTerm` | `searchVal` (expression tree) |
| Case sensitivity (sort) | `caseSensitive: true` | `ignoreCase: false` (**inverted**) |
| Case sensitivity (filter) | `caseSensitive: true` | `ignoreCase: false` (**inverted**) |
| Filter criteria | `criteria` string | `FilteringLogic` enum on the tree |

The migration is done when no file imports `igniteui-grid-lite` or renders `igc-grid-lite`,
the app builds, and the grid shows the same data, sorting and filtering as before.

---

## Adding Enterprise Features Post-Migration

After you migrate to the Premium Grid, enable the features that were the reason for the migration:

### Row Editing

```html
<igc-grid id="grid" row-editable="true" primary-key="id" height="100%">
  <igc-column field="name" editable="true"></igc-column>
  <igc-column field="price" data-type="number" editable="true"></igc-column>
</igc-grid>
```

> **Note:** We strongly recommend that you set `primary-key` when you use editing, selection, or row-targeted APIs (`getRowByKey`, row pinning, transactions). Without it, the grid uses object identity. Object identity breaks across virtualization and remote data.

### Row Selection

```html
<igc-grid id="grid" row-selection="multiple" primary-key="id" height="100%">
  <!-- columns -->
</igc-grid>
```

```typescript
grid.addEventListener('rowSelectionChanging', (e: CustomEvent<IgcRowSelectionEventArgs>) => {
  console.log('Selected rows:', e.detail.added);
});
```

### Paging

```html
<igc-grid id="grid" primary-key="id" height="100%">
  <!-- columns -->
  <igc-paginator per-page="15"></igc-paginator>
</igc-grid>
```

### GroupBy

```html
<igc-grid id="grid" primary-key="id" height="100%">
  <igc-column field="category" groupable="true"></igc-column>
</igc-grid>
```

```typescript
grid.groupBy([{ fieldName: 'category', dir: SortingDirection.Asc }]);
```

### Column Pinning

```typescript
const column = grid.getColumnByName('name');
column.pin();    // pin to start (default)
column.unpin();
```

### Summaries

```html
<igc-column field="price" data-type="number" has-summary="true"></igc-column>
```

### Toolbar (Column Hiding, Pinning, Export)

```html
<igc-grid id="grid" auto-generate="true" height="100%">
  <igc-grid-toolbar>
    <igc-grid-toolbar-title>My Grid</igc-grid-toolbar-title>
    <igc-grid-toolbar-actions>
      <igc-grid-toolbar-advanced-filtering></igc-grid-toolbar-advanced-filtering>
      <igc-grid-toolbar-hiding></igc-grid-toolbar-hiding>
      <igc-grid-toolbar-pinning></igc-grid-toolbar-pinning>
      <igc-grid-toolbar-exporter></igc-grid-toolbar-exporter>
    </igc-grid-toolbar-actions>
  </igc-grid-toolbar>
  <!-- columns -->
</igc-grid>
```

### Advanced Filtering Dialog

```typescript
grid.allowAdvancedFiltering = true;
grid.openAdvancedFilteringDialog();
```

### Excel-Style Filter UI

```typescript
grid.filterMode = 'excelStyleFilter';  // default is 'quickFilter'
```

### Batch Editing

```html
<igc-grid id="grid" batch-editing="true" row-editable="true" primary-key="id" height="100%">
  <igc-column field="name" editable="true"></igc-column>
</igc-grid>
```
