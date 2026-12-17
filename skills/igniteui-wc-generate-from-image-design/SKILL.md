---
license: MIT
name: igniteui-wc-generate-from-image-design
description: "Builds an application view from a design image (screenshot, mockup or wireframe) with Ignite UI Web Components and the igniteui-cli and igniteui-theming MCP servers. WHEN TO USE: the user gives a design image and wants a working view from it ('implement this design', 'build this UI', 'convert this mockup'). WHEN NOT TO USE: the design is a Figma file or URL (use igniteui-wc-figma-to-app), or the user only restyles views that exist (use igniteui-wc-customize-component-theme)."
user-invocable: true
---

# Build a View from a Design Image

Do the steps in order. Steps 1 to 4 come before the first line of implementation code. The
steps use the tools of the Ignite UI CLI MCP server (`list_components`, `get_doc`,
`get_api_reference`) and of the Ignite UI Theming MCP server. If these tools are missing, set
up the servers as the
[MCP Server](../igniteui-wc-choose-components/SKILL.md#mcp-server) section of
`igniteui-wc-choose-components` shows.

## 1. Analyze the Image

Read [references/component-mapping.md](references/component-mapping.md). Then read the image,
and for each visible region identify:

- **Layout structure:** grid rows and columns, sidebar, navbar, content area, and the
  proportions of the major regions. Record proportions, not pixel values or breakpoints: the
  first version uses a flexible layout, and step 6 refines the CSS.
- **Component type:** chart, list, card, grid, form, navigation.
- **Color palette:** primary, secondary, surface or background, accent and text colors.
- **Typography:** font sizes, weights and letter spacing.
- **Surface styling:** borders, radius, shadows and dividers.
- **Data:** the mock data that the view needs (time series, lists, KPIs, tables, schedules).
- **Spacing:** a small spacing scale from the padding and the gaps of the design.

Build a decomposition table with one row for each visible region:

| Region | Visual role | Candidate component | Custom CSS required | Data type |
|---|---|---|---|---|
| Example: sidebar item list | repeated rows with icon + label | `IgcListComponent` + `IgcListItemComponent` | yes - item height, icon size | domain-appropriate mock data |
| Example: top bar | brand + tabs + search | `IgcNavbarComponent` | yes - multi-zone slot layout | n/a |
| Example: side panel | always-visible navigation | `IgcNavDrawerComponent` | yes - width, item styling | n/a |

Start each region with the closest Ignite UI component from the component mapping. Try
design tokens, slots and documented `::part(...)` selectors first. Use plain semantic HTML
only when the structure of the component cannot match the design, and write the reason in a
code comment.

Then write a short implementation brief: the component of each region, the regions in plain
HTML, the theme strategy, the packages and registrations, and your assumptions. Translate the
image into CSS Grid rows and columns, with the desktop proportions first and the stacking
rules for smaller screens after them.

The step is done when the table has a row for each visible region and the brief is written.

## 2. Find the Components

Call `list_components` with `framework: "webcomponents"` and a narrow filter for each UI
pattern, for example `list view` instead of `list`:

- `chart`, `sparkline`: data visualization
- `list view`, `card`, `avatar`, `badge`: data display
- `nav`, `navbar`, `drawer`, `dock manager`: navigation and shell layouts
- `progress`: metrics
- `grid lite`, `data grid`, `tree grid`: tabular data
- `calendar`, `date picker`, `combo`, `select`, `input`: forms and scheduling

For each chosen component, read:

- **Usage, HTML examples, slots, registration:**
  `get_doc({ framework: "webcomponents", name: "<doc-name>" })`, with the `name` field from
  `list_components`, not the display title.
- **Every property, method and event:**
  `get_api_reference({ platform: "webcomponents", component: "<ClassName>" })`. Call
  `search_api` first when you do not know the class name.
- **A feature question,** such as how to configure a component for a behavior:
  `search_docs`.

Check the `igniteui-*` dependencies in `package.json` when the package choice, the
registration or the theme depends on them. A project with no license uses the trial
packages: they are valid, not blocked. A project with `@infragistics/igniteui-webcomponents-*`
packages uses the licensed import paths of the component mapping.

The step is done when each row of the table has a doc name, and you read its `get_doc` result.

## 3. Generate the Theme

[`igniteui-wc-customize-component-theme`](../igniteui-wc-customize-component-theme/SKILL.md)
has the general theming rules: the palette tokens, the seed colors and the theme files. This
step adds the image workflow.

### 3a. Look for a theme in the app (always first)

Read the entry point and the main stylesheets (`main.ts`, `index.ts`, `app.ts`,
`styles.css`). Look for an imported pre-built theme, such as
`igniteui-webcomponents/themes/light/material.css`, and for palette tokens, typography or
elevation variables of the app.

- **The app has a theme:** keep its design system, variant and palette, unless the user asks
  for a global change. Go to 3c, and add only scoped overrides for the components of the new
  view.
- **The app has no theme:** continue with 3b.

### 3b. Create a theme (only for an app without one)

1. Read the guidance first: `read_resource({ uri: "theming://guidance/colors/rules" })`. It
   gives the theme inputs and the luminance and variant rules.
2. Choose the design system: from the workspace, a request of the user, or the closest visual
   match.
3. Extract from the image only the colors for these inputs.
4. Call `create_palette`, or `create_custom_palette` when the design has several surface
   depths or accent families, or when `create_palette` cannot match the image:

   ```
   create_palette({
     primary: "<color extracted from image for primary slot>",
     secondary: "<color extracted from image for secondary slot>",
     surface: "<color extracted from image for surface/background slot>",
     variant: "<resolved theme variant>",
     platform: "webcomponents"
   })
   ```

5. Import the pre-built theme CSS of the chosen design system and variant. Use `get_color` to
   turn the palette into CSS custom properties for the app tokens and the component tokens.
6. Set the typography with CSS `font-family`, `font-size` and `font-weight` rules, and the
   elevations with `box-shadow` values or shadow variables. Ignite UI Web Components apps do not
   use the Sass typography mixins.

Read each luminance warning in the result and act on it. When one surface color does not
cover the surface depths of the design, define a variable for each depth in the main
stylesheet, such as `--surface-1` and `--surface-2`.

### 3c. Map the component tokens (always)

Do this for each Ignite UI component family that exposes design tokens: cards, inputs, select,
combo, navbar, nav drawer, list, tabs, date pickers, chips and others. Query the server before
you read the image:

1. Call `get_component_design_tokens(component)`. Find the tokens of the visible surfaces,
   text, borders, icons and states.
2. Read the value of each of these tokens from the region of the component in the image.
   Zoom into the region.
3. Resolve each value to a palette token or a variable of the app. Call
   `create_component_theme(component, platform, licensed, tokens)` with only the tokens whose
   value differs from the global theme, and apply its output as it shows.

For example, for a grid: `get_component_design_tokens("grid")` returns `header-background`,
`content-background`, `row-hover-background` and other tokens. Read the header, row and hover
colors from the image, resolve them, and call
`create_component_theme("grid", ...)` with these three tokens only.

A component with no practical token surface gets documented properties, `::part(...)`
selectors or wrapper styles. A region in plain HTML gets no component theme.

The step is done when the app has a theme, and each component family of the table has its
token overrides or a note that it needs none.

## 4. Install and Register

General UI components are in `igniteui-webcomponents`, and Grid Lite is in
`igniteui-grid-lite`. Advanced grids, the dock manager and the charts are in other packages,
with other names for the trial and the licensed versions: see the component mapping.

When a package is missing, name the exact packages and versions, and ask the user before you
install them or change a dependency manifest. Register only the custom elements that the view
uses, with `defineComponents(...)` in the entry point or the setup module of the app. In a
React, Angular or Vue app, follow
[`igniteui-wc-integrate-with-framework`](../igniteui-wc-integrate-with-framework/SKILL.md).

## 5. Implement

Read [references/gotchas.md](references/gotchas.md) first: it has the registration, chart,
property and theming pitfalls.

- Use the Ignite UI component of each region, with CSS Grid and Flexbox for the layout. Use
  plain HTML only for the regions that the brief names.
- Keep layout, spacing, typography and surface styles in stylesheets, not in inline styles.
- Take colors from the palette tokens or the variables of the app.
- Use slots, parts and documented APIs before a shadow DOM workaround.
- Use typed mock data that matches the domain and the density of the design, with the
  content that the image shows.
- Match the spacing, the hierarchy and the data density first. Add interactivity after them.
- When the image is ambiguous, write the assumption down.

## 6. Refine

Compare the view with the image. Start with the most distinctive differences (panel
proportions, chart shape, button prominence), then the details (row heights, spacing between
regions). Use `set_size`, `set_spacing` and `set_roundness` of the theming server, the
component tokens, and the layout CSS.

## 7. Validate

Repeat until the view matches the design:

1. Build, and fix each TypeScript, registration, markup or build error at once.
2. Run the tests and the app.
3. Compare the view with the image: panel proportions, control density, chart shape, legend
   placement, button prominence, row heights and the spacing between regions.
4. Fix the differences. Typical fixes are the chart data density, smoothing or markers, the
   layout ratios, the navigation mode, the component or package choice, the token overrides,
   and a section or a registration that is missing.

When the agent has no browser or screenshot tool, the user does the visual comparison and
reports the differences.

The view is done when the build has no errors, each region of the table renders, and the
comparison shows no difference that the user did not accept.
