# Data Grid Assignment

Advanced Data Grid component: **virtualized**, **editable**, **accessible**. Built from scratch with React 18, TypeScript (strict), Tailwind CSS, and Storybook. No react-table, tanstack, react-window, or component libraries.

## Features

- **50,000+ rows** with custom row and column virtualization
- **Sticky headers** and **pinned columns** (left)
- **Multi-column sorting** (deterministic, priority-based)
- **Column resizing**, **reordering** (move left/right), and **visibility** toggles
- **In-cell editing** with async validation (mocked), **optimistic UI**, and **rollback on failure**
- **Keyboard**: Enter to edit, Escape to cancel, double-click to edit
- **ARIA** grid semantics: `role="grid"`, `role="row"`, `role="columnheader"`, `role="gridcell"`, `aria-sort`, `aria-rowindex`, `aria-colindex`
- **Undo** for column actions (resize, reorder, visibility) and cell edits

## Tech Stack

- React 18, TypeScript (strict: `noImplicitAny`, `strictNullChecks`, `noUncheckedIndexedAccess`)
- Vite 6, Tailwind CSS, Storybook 8, Chromatic, @storybook/addon-a11y (axe)

## Project structure

```
src/
  components/
    DataGrid/
      DataGrid.tsx       # Main grid
      DataGridHeader.tsx  # Sticky header, sort, resize, menu
      DataGridBody.tsx    # Virtualized body, cells, edit
      DefaultTextEditor.tsx
      types.ts           # ColumnDef, SortState, EditState, etc.
      useVirtualization.ts  # Custom row/column virtualization
      useGridState.ts     # Columns, sort, edit, undo
      DataGrid.stories.tsx
      index.ts
  index.css
  main.tsx
.storybook/
  main.ts
  preview.ts
```

## Scripts

```bash
npm install
npm run dev          # Vite app
npm run storybook    # Storybook on :6006
npm run build-storybook
npm run chromatic    # Publish to Chromatic (requires CHROMATIC_PROJECT_TOKEN)
```

## Storybook & Chromatic

- **Stories**: Default, Scale50k (50k rows), ValidationFailure (optimistic + rollback), Accessible, HighContrast
- **a11y**: Use `@storybook/addon-a11y` in Storybook for axe checks
- **Chromatic**: `npx chromatic --project-token=<token>`. Get a token at [chromatic.com](https://www.chromatic.com/).
- **Vercel**: Deploy the `storybook-static` folder (from `npm run build-storybook`) to Vercel for a public Storybook URL.

## DataGrid API

```tsx
<DataGrid<Row>
  columns={ColumnDef<Row>[]}
  data={Row[]}
  onDataChange={(data) => setData(data)}  // optional, controlled
  rowHeight={36}
  headerHeight={40}
  simulateValidationFailure={false}  // for demo: always fail validation
/>
```

### ColumnDef

- `id`, `header`, `accessor` (key or `(row) => value`), `width`, `minWidth`
- `pinned?: 'left' | 'right'`, `visible`, `sortable`, `resizable`
- `renderer?`, `editor?` (e.g. `DefaultTextEditor`), `validator?` (async, returns `{ valid, message? }`)

## Performance

- Custom virtualization: only visible rows and columns are rendered. Overscan for smooth scrolling.
- 50k rows: run **Scale50k** in Storybook and scroll; target 60 FPS on modern hardware.

## Accessibility

- ARIA grid roles and attributes; `aria-sort` on sorted columns; `aria-readonly` on read-only cells.
- Keyboard: Enter to edit, Escape to cancel. Screen readers can use the grid with `role="grid"`.

## License

MIT
