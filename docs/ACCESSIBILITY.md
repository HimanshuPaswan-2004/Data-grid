# Accessibility Report

## ARIA

- **Grid**: `role="grid"` on the scroll container, `aria-label="Data grid"`, `aria-rowcount`, `aria-colcount`.
- **Header**: `role="row"`, `role="columnheader"`, `aria-sort="ascending"|"descending"` when sorted.
- **Body**: `role="row"` with `aria-rowindex`, `role="gridcell"` with `aria-colindex`, `aria-readonly` when the cell has no editor.

## Keyboard

- **Enter** on a focused cell: start in-cell edit (if the column has an editor).
- **Escape**: cancel edit.
- **Double-click**: start edit.
- **Tab**: move focus between focusable elements; no focus trap.

## Screen readers

- Grid is announced as a grid with row/column counts.
- Sorted columns announce `aria-sort`.
- Editable vs read-only is conveyed via `aria-readonly`.

## Testing

1. **Storybook a11y addon**: In any DataGrid story, open the **Accessibility** tab and run axe. Fix any reported issues.
2. **Manual**: Navigate with Tab, Enter, Escape. Use a screen reader (NVDA, VoiceOver) to confirm row/column and sort announcements.
