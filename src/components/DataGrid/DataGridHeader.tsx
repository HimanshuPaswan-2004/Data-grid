import { useEffect, useState } from "react";
import type { ColumnDef, SortState } from "./types";
import type { UseVirtualizationResult } from "./useVirtualization";

type VisibleCol = ColumnDef<Record<string, unknown>> & {
  width: number;
  order: number;
  visible: boolean;
};

export interface DataGridHeaderProps {
  columns: VisibleCol[];
  virt: UseVirtualizationResult;
  sort: SortState[];
  headerHeight: number;
  onResize: (columnId: string, width: number) => void;
  onReorder: (columnId: string, newOrder: number) => void;
  onVisibility: (columnId: string, visible: boolean) => void;
  onSort: (columnId: string) => void;
}

export function DataGridHeader({
  columns,
  virt,
  sort,
  headerHeight,
  onResize,
  onReorder,
  onVisibility,
  onSort,
}: DataGridHeaderProps) {
  const [resizing, setResizing] = useState<{ id: string; startX: number; startW: number } | null>(
    null
  );
  const [menu, setMenu] = useState<string | null>(null);

  const handleResizeStart = (e: React.MouseEvent, id: string, w: number) => {
    e.preventDefault();
    setResizing({ id, startX: e.clientX, startW: w });
  };

  useEffect(() => {
    if (!resizing) return;
    const onMove = (e: MouseEvent) => {
      const def = columns.find((c) => c.id === resizing.id);
      const min = def?.minWidth ?? 50;
      const dw = e.clientX - resizing.startX;
      onResize(resizing.id, Math.max(min, resizing.startW + dw));
    };
    const onUp = () => setResizing(null);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [resizing, columns, onResize]);

  return (
    <div
      className="sticky top-0 z-10 flex shrink-0 border-b border-gray-200 bg-gray-100"
      style={{ height: headerHeight }}
      role="row"
    >
      {virt.visibleColumns.map((col, idx) => {
        const def = columns.find((c) => c.id === col.id);
        if (!def) return null;
        const s = sort.find((x) => x.key === col.id);
        const isPinnedLeft = col.isPinned && col.pinned === "left";
        return (
          <div
            key={col.id}
            className="relative flex shrink-0 items-center border-r border-gray-200"
            style={{
              width: col.width,
              left: isPinnedLeft ? col.left : undefined,
              minWidth: col.width,
              position: isPinnedLeft ? ("sticky" as const) : undefined,
              zIndex: isPinnedLeft ? 2 : 1,
              backgroundColor: isPinnedLeft ? "rgb(243 244 246)" : undefined,
            }}
            role="columnheader"
            aria-colindex={idx + 1}
            aria-sort={
              s
                ? (s.dir === "asc"
                    ? "ascending"
                    : "descending")
                : undefined
            }
          >
            <button
              type="button"
              onClick={() => def.sortable && onSort(col.id)}
              className="flex flex-1 items-center gap-1 truncate px-2 py-1 text-left text-sm font-medium text-gray-800"
              disabled={!def.sortable}
            >
              <span className="truncate">{def.header}</span>
              {s && (
                <span className="text-xs" aria-hidden>
                  {s.dir === "asc" ? "↑" : "↓"}
                </span>
              )}
            </button>
            {def.resizable && (
              <div
                role="separator"
                aria-orientation="vertical"
                className="absolute right-0 top-0 h-full w-1 cursor-col-resize hover:bg-blue-400"
                onMouseDown={(e) => handleResizeStart(e, col.id, col.width)}
              />
            )}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenu(menu === col.id ? null : col.id)}
                className="rounded p-0.5 text-gray-500 hover:bg-gray-200"
                aria-haspopup="menu"
                aria-expanded={menu === col.id}
              >
                ⋮
              </button>
              {menu === col.id && (
                <div
                  className="absolute right-0 top-full z-20 mt-1 min-w-[120px] rounded border border-gray-200 bg-white py-1 shadow"
                  role="menu"
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full px-3 py-1 text-left text-sm hover:bg-gray-100"
                    onClick={() => {
                      onVisibility(col.id, false);
                      setMenu(null);
                    }}
                  >
                    Hide column
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full px-3 py-1 text-left text-sm hover:bg-gray-100"
                    onClick={() => {
                      const cur = def.order;
                      if (cur > 0) onReorder(col.id, cur - 1);
                      setMenu(null);
                    }}
                  >
                    Move left
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    className="block w-full px-3 py-1 text-left text-sm hover:bg-gray-100"
                    onClick={() => {
                      const cur = def.order;
                      if (cur < columns.length - 1) onReorder(col.id, cur + 1);
                      setMenu(null);
                    }}
                  >
                    Move right
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
