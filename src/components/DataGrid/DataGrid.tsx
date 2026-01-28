/**
 * DataGrid – virtualized, editable, accessible. Built from scratch.
 * ARIA: role=grid, role=row, role=columnheader, role=gridcell.
 */

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { ColumnDef, ColumnState, SortState } from "./types";
import { useVirtualization } from "./useVirtualization";
import { useGridState } from "./useGridState";
import { DataGridHeader } from "./DataGridHeader";
import { DataGridBody } from "./DataGridBody";

const ROW_HEIGHT = 36;
const HEADER_HEIGHT = 40;

export interface DataGridProps<T extends Record<string, unknown>> {
  columns: ColumnDef<T>[];
  data: T[];
  onDataChange?: (data: T[]) => void;
  rowHeight?: number;
  headerHeight?: number;
  /** Simulate async validation failure (for demo). */
  simulateValidationFailure?: boolean;
}

function getValue<T>(row: T, col: ColumnDef<T>): unknown {
  if (typeof col.accessor === "function") return col.accessor(row);
  return row[col.accessor as keyof T];
}

function setValue<T extends Record<string, unknown>>(
  row: T,
  col: ColumnDef<T>,
  value: unknown
): void {
  const key = (typeof col.accessor === "string" ? col.accessor : col.id) as keyof T;
  (row as Record<string, unknown>)[key as string] = value;
}

export function DataGrid<T extends Record<string, unknown>>({
  columns,
  data: initialData,
  onDataChange,
  rowHeight = ROW_HEIGHT,
  headerHeight = HEADER_HEIGHT,
  simulateValidationFailure = false,
}: DataGridProps<T>) {
  const [data, setData] = useState<T[]>(initialData);
  const [scrollTop, setScrollTop] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);
  const [containerSize, setContainerSize] = useState({ w: 600, h: 400 });
  const [focused, setFocused] = useState<{ row: number; col: number } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const effectiveData = onDataChange ? initialData : data;
  const setEffectiveData = useCallback(
    (updater: (prev: T[]) => T[]) => {
      const next = updater(effectiveData);
      if (onDataChange) onDataChange(next);
      else setData(next);
    },
    [effectiveData, onDataChange]
  ) as (updater: (prev: T[]) => T[]) => void;

  const {
    state,
    initColumns,
    resize,
    reorder,
    setVisibility,
    setSort,
    startEdit,
    commitEdit,
    rollbackEdit,
    cancelEdit,
    setEditValidating,
    setEditError,
    undo,
  } = useGridState<T>({ columns, data: effectiveData });

  const visibleCols = useMemo(() => {
    const byId = new Map(state.columnState.map((c: ColumnState) => [c.id, c]));
    type DefWithState = { def: ColumnDef<T>; s: ColumnState | undefined };
    return state.columnDefs
      .map((d: ColumnDef<T>) => ({ def: d, s: byId.get(d.id) }))
      .filter(({ s }: DefWithState) => s?.visible !== false)
      .sort((a: DefWithState, b: DefWithState) => (a.s?.order ?? 0) - (b.s?.order ?? 0))
      .map(({ def, s }: DefWithState) => ({
        ...def,
        width: s?.width ?? def.width,
        order: s?.order ?? 0,
        visible: s?.visible !== false,
      }));
  }, [state.columnDefs, state.columnState]);

  const sortedData = useMemo(() => {
    const s = state.sort;
    if (!s.length) return effectiveData;
    const arr = [...effectiveData];
    arr.sort((a: T, b: T) => {
      for (const { key, dir } of s) {
        const col = columns.find((c: ColumnDef<T>) => c.id === key) ?? ({} as ColumnDef<T>);
        const va = getValue(a, col);
        const vb = getValue(b, col);
        const cmp = compare(va, vb);
        if (cmp !== 0) return dir === "asc" ? cmp : -cmp;
      }
      return 0;
    });
    return arr;
  }, [effectiveData, state.sort, columns]);

  function compare(a: unknown, b: unknown): number {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    if (typeof a === "number" && typeof b === "number") return a - b;
    return String(a).localeCompare(String(b));
  }

  const virt = useVirtualization({
    scrollTop,
    scrollLeft,
    containerHeight: containerSize.h - headerHeight,
    containerWidth: containerSize.w,
    rowHeight,
    rowCount: sortedData.length,
    columns: visibleCols.map((c: ColumnDef<T> & { width: number; order: number }) => ({
      id: c.id,
      width: c.width,
      pinned: c.pinned,
      order: c.order,
    })),
  });

  const handleSave = useCallback(
    (rowIndex: number, columnId: string, newValue: unknown, prevValue: unknown) => {
      const def = visibleCols.find((c: ColumnDef<T> & { width: number }) => c.id === columnId);
      if (!def) return;
      const row = sortedData[rowIndex];
      if (!row) return;
      const idx = effectiveData.findIndex((r) => r === row);
      if (idx < 0) return;

      setEffectiveData((p) => {
        const copy = p.slice();
        const r = { ...copy[idx] } as T;
        setValue(r, def, newValue);
        copy[idx] = r;
        return copy;
      });
      setEditValidating();

      const run = async () => {
        if (def.validator) {
          const result = await def.validator(
            newValue,
            row as Record<string, unknown>,
            columnId
          );
          if (simulateValidationFailure || !result.valid) {
            setEffectiveData((p) => {
              const c2 = p.slice();
              const r2 = { ...c2[idx] } as T;
              setValue(r2, def, prevValue);
              c2[idx] = r2;
              return c2;
            });
            setEditError(result.message ?? "Validation failed");
            rollbackEdit();
            return;
          }
        }
        commitEdit(idx, columnId, prevValue);
      };
      run();
    },
    [
      visibleCols,
      sortedData,
      effectiveData,
      simulateValidationFailure,
      setEditValidating,
      setEffectiveData,
      setEditError,
      rollbackEdit,
      commitEdit,
    ]
  );

  const handleUndo = useCallback(() => {
    undo((dataIndex, c, v) => {
      const def = visibleCols.find((col: ColumnDef<T> & { width: number }) => col.id === c);
      if (!def) return;
      setEffectiveData((p) => {
        const copy = p.slice();
        const row = { ...copy[dataIndex] } as T;
        setValue(row, def, v);
        copy[dataIndex] = row;
        return copy;
      });
    });
  }, [undo, visibleCols, setEffectiveData]);

  const toggleSort = useCallback(
    (columnId: string) => {
      const next = state.sort.slice();
      const i = next.findIndex((s: SortState) => s.key === columnId);
      if (i >= 0) {
        const cur = next[i];
        if (cur?.dir === "asc") {
          next[i] = { key: cur.key, dir: "desc" as const, priority: cur.priority };
        } else {
          next.splice(i, 1);
        }
      } else {
        const priority = next.length;
        next.push({ key: columnId, dir: "asc", priority });
      }
      setSort(next);
    },
    [state.sort, setSort]
  );

  const measure = useCallback(() => {
    const el = scrollRef.current;
    if (el) setContainerSize({ w: el.clientWidth, h: el.clientHeight });
  }, []);

  useEffect(() => {
    initColumns(columns);
  }, [columns, initColumns]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div
      className="flex flex-col overflow-hidden rounded border border-gray-200 bg-white"
      style={{ height: "100%", minHeight: 400 }}
    >
      <div className="flex items-center gap-2 border-b border-gray-200 bg-gray-50 px-2 py-1">
        <button
          type="button"
          onClick={handleUndo}
          disabled={state.undoStack.length === 0}
          className="rounded px-2 py-1 text-sm text-gray-700 hover:bg-gray-200 disabled:opacity-50"
        >
          Undo {state.undoStack.length > 0 ? `(${state.undoStack.length})` : ""}
        </button>
      </div>
      <div
        ref={scrollRef}
        className="flex-1 overflow-auto"
        onScroll={(e) => {
          setScrollTop((e.target as HTMLDivElement).scrollTop);
          setScrollLeft((e.target as HTMLDivElement).scrollLeft);
        }}
        role="grid"
        aria-label="Data grid"
        aria-rowcount={sortedData.length}
        aria-colcount={visibleCols.length}
      >
        <div
          style={{
            width: Math.max(containerSize.w, virt.pinnedLeftWidth + virt.scrollableWidth + virt.pinnedRightWidth),
            minHeight: virt.totalRowHeight + headerHeight,
          }}
        >
          <DataGridHeader
            columns={visibleCols as (ColumnDef<Record<string, unknown>> & { width: number; order: number; visible: boolean })[]}
            virt={virt}
            sort={state.sort}
            headerHeight={headerHeight}
            onResize={resize}
            onReorder={reorder}
            onVisibility={setVisibility}
            onSort={toggleSort}
          />
          <DataGridBody
            data={sortedData}
            columns={visibleCols as (ColumnDef<Record<string, unknown>> & { width: number; order: number; visible: boolean })[]}
            virt={virt}
            rowHeight={rowHeight}
            edit={state.edit}
            focused={focused}
            onFocus={setFocused}
            onStartEdit={startEdit}
            onSave={handleSave}
            onCancelEdit={cancelEdit}
            getValue={getValue}
          />
        </div>
      </div>
    </div>
  );
}
