import type { ColumnDef, EditState } from "./types";
import type { UseVirtualizationResult } from "./useVirtualization";

type VisibleCol = ColumnDef<Record<string, unknown>> & {
  width: number;
  order: number;
  visible: boolean;
};

export interface DataGridBodyProps<T extends Record<string, unknown>> {
  data: T[];
  columns: VisibleCol[];
  virt: UseVirtualizationResult;
  rowHeight: number;
  edit: EditState | null;
  focused: { row: number; col: number } | null;
  onFocus: (cell: { row: number; col: number } | null) => void;
  onStartEdit: (rowIndex: number, columnId: string, prev: unknown, pending: unknown) => void;
  onSave: (rowIndex: number, columnId: string, newVal: unknown, prev: unknown) => void;
  onCancelEdit: () => void;
  getValue: (row: T, col: ColumnDef<T>) => unknown;
}

export function DataGridBody<T extends Record<string, unknown>>({
  data,
  columns,
  virt,
  rowHeight,
  edit,
  focused,
  onFocus,
  onStartEdit,
  onSave,
  onCancelEdit,
  getValue,
}: DataGridBodyProps<T>) {
  return (
    <div
      style={{
        height: virt.totalRowHeight,
        marginTop: 0,
        position: "relative",
      }}
    >
      <div
        style={{
          transform: `translateY(${virt.offsetY}px)`,
          height: virt.visibleRowCount * rowHeight,
        }}
      >
        {Array.from({ length: virt.visibleRowCount }, (_, i) => {
          const rowIndex = virt.rowStart + i;
          const row = data[rowIndex];
          if (row == null) return null;
          return (
            <div
              key={rowIndex}
              className="flex border-b border-gray-200"
              style={{ height: rowHeight }}
              role="row"
              aria-rowindex={rowIndex + 2}
            >
              {virt.visibleColumns.map((col, colIdx) => {
                const def = columns.find((c) => c.id === col.id);
                if (!def) return null;
                const value = getValue(row, def as ColumnDef<T>);
                const isEditing =
                  edit?.rowIndex === rowIndex && edit?.columnId === col.id;
                const isPinnedLeft = col.isPinned && col.pinned === "left";

                return (
                  <div
                    key={col.id}
                    className="flex shrink-0 items-center truncate border-r border-gray-200 px-2 py-1 text-sm"
                    style={{
                      width: col.width,
                      left: isPinnedLeft ? col.left : undefined,
                      minWidth: col.width,
                      position: isPinnedLeft ? ("sticky" as const) : undefined,
                      zIndex: isPinnedLeft ? 1 : 0,
                      backgroundColor: isPinnedLeft ? "rgb(249 250 251)" : undefined,
                    }}
                    role="gridcell"
                    aria-colindex={colIdx + 1}
                    aria-readonly={!def.editor}
                    tabIndex={focused?.row === rowIndex && focused?.col === colIdx ? 0 : -1}
                    onFocus={() => onFocus({ row: rowIndex, col: colIdx })}
                    onBlur={() => {}}
                    onDoubleClick={() => {
                      if (def.editor) onStartEdit(rowIndex, col.id, value, value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && def.editor) {
                        e.preventDefault();
                        onStartEdit(rowIndex, col.id, value, value);
                      }
                    }}
                  >
                    {isEditing && def.editor ? (
                      <def.editor
                        value={edit?.pendingValue ?? value}
                        row={row}
                        rowIndex={rowIndex}
                        columnId={col.id}
                        onSave={(v) => onSave(rowIndex, col.id, v, value)}
                        onCancel={onCancelEdit}
                      />
                    ) : def.renderer ? (
                      def.renderer({
                        value,
                        row,
                        rowIndex,
                        columnId: col.id,
                      })
                    ) : (
                      <span className="truncate">{String(value ?? "")}</span>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
