/**
 * Custom row and column virtualization. No react-window, react-virtualized, or tanstack/virtual.
 */

const ROW_OVERSCAN = 3;
const COL_OVERSCAN = 2;

export interface VirtualColumnInput {
  id: string;
  width: number;
  pinned?: "left" | "right";
  order: number;
}

export interface VirtualColumnOutput {
  id: string;
  width: number;
  left: number;
  pinned?: "left" | "right";
  isPinned: boolean;
}

export interface UseVirtualizationParams {
  scrollTop: number;
  scrollLeft: number;
  containerHeight: number;
  containerWidth: number;
  rowHeight: number;
  rowCount: number;
  columns: VirtualColumnInput[];
}

export interface UseVirtualizationResult {
  rowStart: number;
  rowEnd: number;
  visibleRowCount: number;
  totalRowHeight: number;
  offsetY: number;
  visibleColumns: VirtualColumnOutput[];
  pinnedLeftWidth: number;
  pinnedRightWidth: number;
  scrollableWidth: number;
}

function getOrderedColumns(columns: VirtualColumnInput[]): VirtualColumnInput[] {
  const byOrder = [...columns].filter((c) => c.width > 0);
  byOrder.sort((a, b) => a.order - b.order);
  return byOrder;
}

export function useVirtualization(params: UseVirtualizationParams): UseVirtualizationResult {
  const {
    scrollTop,
    scrollLeft,
    containerHeight,
    containerWidth,
    rowHeight,
    rowCount,
    columns,
  } = params;

  const ordered = getOrderedColumns(columns);
  const pinnedLeft = ordered.filter((c) => c.pinned === "left");
  const pinnedRight = ordered.filter((c) => c.pinned === "right");
  const scrollable = ordered.filter((c) => !c.pinned || (c.pinned !== "left" && c.pinned !== "right"));

  const pinnedLeftWidth = pinnedLeft.reduce((s, c) => s + c.width, 0);
  const pinnedRightWidth = pinnedRight.reduce((s, c) => s + c.width, 0);
  const scrollableTotalWidth = scrollable.reduce((s, c) => s + c.width, 0);
  const scrollableWidth = Math.max(0, containerWidth - pinnedLeftWidth - pinnedRightWidth);

  // Row virtualization
  const totalRowHeight = rowCount * rowHeight;
  const startRow = Math.max(0, Math.floor(scrollTop / rowHeight) - ROW_OVERSCAN);
  const visibleCount = Math.ceil(containerHeight / rowHeight) + 2 * ROW_OVERSCAN;
  const endRow = Math.min(rowCount, startRow + visibleCount);
  const visibleRowCount = Math.max(0, endRow - startRow);
  const offsetY = startRow * rowHeight;

  // Column virtualization: which scrollable columns intersect [scrollLeft, scrollLeft + scrollableWidth]?
  let cum = 0;
  const scrollableWithCum: { col: VirtualColumnInput; xStart: number; xEnd: number }[] = [];
  for (const c of scrollable) {
    const xStart = cum;
    const xEnd = cum + c.width;
    scrollableWithCum.push({ col: c, xStart, xEnd });
    cum = xEnd;
  }

  const viewportStart = scrollLeft;
  const viewportEnd = scrollLeft + scrollableWidth;
  const visibleScrollable = scrollableWithCum.filter(
    (s) => s.xEnd > viewportStart - (COL_OVERSCAN * 100) && s.xStart < viewportEnd + (COL_OVERSCAN * 100)
  );

  const visibleColumns: VirtualColumnOutput[] = [];

  let left = 0;
  for (const c of pinnedLeft) {
    visibleColumns.push({
      id: c.id,
      width: c.width,
      left,
      pinned: "left",
      isPinned: true,
    });
    left += c.width;
  }

  const bodyLeft = pinnedLeftWidth;
  for (const { col, xStart } of visibleScrollable) {
    visibleColumns.push({
      id: col.id,
      width: col.width,
      left: bodyLeft + (xStart - scrollLeft),
      isPinned: false,
    });
  }

  left = containerWidth - pinnedRightWidth;
  for (const c of pinnedRight) {
    visibleColumns.push({
      id: c.id,
      width: c.width,
      left,
      pinned: "right",
      isPinned: true,
    });
    left += c.width;
  }

  return {
    rowStart: startRow,
    rowEnd: endRow,
    visibleRowCount,
    totalRowHeight,
    offsetY,
    visibleColumns,
    pinnedLeftWidth,
    pinnedRightWidth,
    scrollableWidth: scrollableTotalWidth,
  };
}
