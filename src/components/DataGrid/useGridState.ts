/**
 * Grid state: columns (resize, reorder, visibility), sort, edit, undo.
 * React state + callbacks only. No Redux/Zustand/Jotai/Recoil.
 */

import { useCallback, useReducer } from "react";
import type {
  ColumnDef,
  ColumnState,
  EditState,
  SortState,
  UndoAction,
} from "./types";

const MAX_UNDO = 50;

export interface GridStateReducerAction<
  T = Record<string, unknown>,
> {
  type:
    | "init_columns"
    | "resize"
    | "reorder"
    | "visibility"
    | "sort"
    | "edit_start"
    | "edit_validate_pending"
    | "edit_commit"
    | "edit_rollback"
    | "edit_cancel"
    | "undo";
  payload?: {
    columnId?: string;
    width?: number;
    newOrder?: number;
    visible?: boolean;
    sort?: SortState[];
    edit?: Partial<EditState>;
    rowIndex?: number;
    dataIndex?: number;
    value?: unknown;
    prevValue?: unknown;
    columnDefs?: ColumnDef<T>[];
  };
}

function buildColumnState(defs: Array<{ id: string; width: number; visible: boolean }>): ColumnState[] {
  return defs.map((d, i) => ({
    id: d.id,
    width: d.width,
    order: i,
    visible: d.visible,
  }));
}

function mergeColumnState(
  defs: Array<{ id: string; width: number; visible: boolean }>,
  state: ColumnState[]
): ColumnState[] {
  const byId = new Map(state.map((s) => [s.id, { ...s }]));
  defs.forEach((d, i) => {
    const s = byId.get(d.id);
    if (s) {
      s.visible = d.visible;
      // keep width/order from state if already present
    } else {
      byId.set(d.id, { id: d.id, width: d.width, order: i, visible: d.visible });
    }
  });
  return Array.from(byId.values()).sort((a, b) => a.order - b.order);
}

export interface GridState<T = Record<string, unknown>> {
  columnDefs: ColumnDef<T>[];
  columnState: ColumnState[];
  sort: SortState[];
  edit: EditState | null;
  undoStack: UndoAction[];
}

function gridReducer<T extends Record<string, unknown>>(
  state: GridState<T>,
  action: GridStateReducerAction<T>
): GridState<T> {
  switch (action.type) {
    case "init_columns": {
      const defs = action.payload?.columnDefs ?? state.columnDefs;
      const next = mergeColumnState(defs, state.columnState);
      return { ...state, columnDefs: defs, columnState: next };
    }
    case "resize": {
      const { columnId, width } = action.payload ?? {};
      if (!columnId || width == null) return state;
      const def = state.columnDefs.find((d) => d.id === columnId);
      const min = def?.minWidth ?? 50;
      const w = Math.max(min, width);
      const prev = state.columnState.find((c) => c.id === columnId);
      const prevWidth = prev?.width ?? def?.width ?? w;
      const next = state.columnState.map((c) =>
        c.id === columnId ? { ...c, width: w } : c
      );
      const undo: UndoAction = { type: "column_resize", columnId, prevWidth };
      const stack = [undo, ...state.undoStack].slice(0, MAX_UNDO);
      return { ...state, columnState: next, undoStack: stack };
    }
    case "reorder": {
      const { columnId, newOrder } = action.payload ?? {};
      if (!columnId || newOrder == null) return state;
      const prev = state.columnState.find((c) => c.id === columnId);
      const prevOrder = prev?.order ?? 0;
      const arr = state.columnState.slice();
      const idx = arr.findIndex((c) => c.id === columnId);
      if (idx < 0) return state;
      const [item] = arr.splice(idx, 1);
      if (!item) return state;
      item.order = newOrder;
      arr.push(item);
      arr.sort((a, b) => a.order - b.order);
      const undo: UndoAction = { type: "column_reorder", columnId, prevOrder };
      const stack = [undo, ...state.undoStack].slice(0, MAX_UNDO);
      return { ...state, columnState: arr, undoStack: stack };
    }
    case "visibility": {
      const { columnId, visible } = action.payload ?? {};
      if (!columnId || visible == null) return state;
      const prev = state.columnState.find((c) => c.id === columnId);
      const prevVisible = prev?.visible ?? true;
      const next = state.columnState.map((c) =>
        c.id === columnId ? { ...c, visible } : c
      );
      const undo: UndoAction = { type: "column_visibility", columnId, prevVisible };
      const stack = [undo, ...state.undoStack].slice(0, MAX_UNDO);
      return { ...state, columnState: next, undoStack: stack };
    }
    case "sort":
      return { ...state, sort: action.payload?.sort ?? [] };
    case "edit_start":
      return { ...state, edit: action.payload?.edit as EditState ?? null };
    case "edit_validate_pending":
      return state.edit
        ? { ...state, edit: { ...state.edit, isvalidating: true, error: undefined } }
        : state;
    case "edit_commit": {
      const { dataIndex, columnId, prevValue } = action.payload ?? {};
      const stack =
        dataIndex != null && columnId != null && prevValue !== undefined
          ? [
              { type: "cell_edit" as const, dataIndex, columnId, prevValue },
              ...state.undoStack,
            ].slice(0, MAX_UNDO)
          : state.undoStack;
      return { ...state, edit: null, undoStack: stack };
    }
    case "edit_rollback":
      return { ...state, edit: null };
    case "edit_cancel":
      return { ...state, edit: null };
    case "undo": {
      const last = state.undoStack[0];
      if (!last) return state;
      const stack = state.undoStack.slice(1);
      if (last.type === "column_resize" && last.columnId) {
        const next = state.columnState.map((c) =>
          c.id === last.columnId ? { ...c, width: last.prevWidth } : c
        );
        return { ...state, columnState: next, undoStack: stack };
      }
      if (last.type === "column_reorder" && last.columnId) {
        const arr = state.columnState.slice();
        const idx = arr.findIndex((c) => c.id === last.columnId);
        if (idx >= 0) {
          const [item] = arr.splice(idx, 1);
          if (item) {
            item.order = last.prevOrder;
            arr.push(item);
          }
          arr.sort((a, b) => a.order - b.order);
          return { ...state, columnState: arr, undoStack: stack };
        }
      }
      if (last.type === "column_visibility" && last.columnId) {
        const next = state.columnState.map((c) =>
          c.id === last.columnId ? { ...c, visible: last.prevVisible } : c
        );
        return { ...state, columnState: next, undoStack: stack };
      }
      if (last.type === "cell_edit") {
        // Actual value rollback is done in the data layer by the parent
        return { ...state, undoStack: stack };
      }
      return { ...state, undoStack: stack };
    }
    default:
      return state;
  }
}

export interface UseGridStateParams<T> {
  columns: ColumnDef<T>[];
  data: T[];
}

export function useGridState<T extends Record<string, unknown>>(
  params: UseGridStateParams<T>
) {
  const { columns } = params;
  const [state, dispatch] = useReducer(
    gridReducer as (s: GridState<T>, a: GridStateReducerAction<T>) => GridState<T>,
    {
      columnDefs: columns,
      columnState: buildColumnState(columns),
      sort: [],
      edit: null,
      undoStack: [],
    } as GridState<T>
  );

  const initColumns = useCallback((defs: ColumnDef<T>[]) => {
    dispatch({ type: "init_columns", payload: { columnDefs: defs } });
  }, []);

  const resize = useCallback((columnId: string, width: number) => {
    dispatch({ type: "resize", payload: { columnId, width } });
  }, []);

  const reorder = useCallback((columnId: string, newOrder: number) => {
    dispatch({ type: "reorder", payload: { columnId, newOrder } });
  }, []);

  const setVisibility = useCallback((columnId: string, visible: boolean) => {
    dispatch({ type: "visibility", payload: { columnId, visible } });
  }, []);

  const setSort = useCallback((sort: SortState[]) => {
    dispatch({ type: "sort", payload: { sort } });
  }, []);

  const startEdit = useCallback(
    (rowIndex: number, columnId: string, previousValue: unknown, pendingValue: unknown) => {
      dispatch({
        type: "edit_start",
        payload: {
          edit: { rowIndex, columnId, previousValue, pendingValue },
        },
      });
    },
    []
  );

  const commitEdit = useCallback(
    (dataIndex: number, columnId: string, prevValue: unknown) => {
      dispatch({
        type: "edit_commit",
        payload: { dataIndex, columnId, prevValue },
      });
    },
    []
  );

  const rollbackEdit = useCallback(() => {
    dispatch({ type: "edit_rollback" });
  }, []);

  const cancelEdit = useCallback(() => {
    dispatch({ type: "edit_cancel" });
  }, []);

  const setEditValidating = useCallback(() => {
    dispatch({ type: "edit_validate_pending" });
  }, []);

  const setEditError = useCallback(
    (error: string) => {
      if (state.edit) {
        dispatch({
          type: "edit_start",
          payload: { edit: { ...state.edit, isvalidating: false, error } },
        });
      }
    },
    [state.edit]
  );

  const undo = useCallback(
    (onCellRevert?: (dataIndex: number, columnId: string, prevValue: unknown) => void) => {
      const top = state.undoStack[0];
      if (top?.type === "cell_edit") {
        onCellRevert?.(top.dataIndex, top.columnId, top.prevValue);
      }
      dispatch({ type: "undo" });
    },
    [state.undoStack]
  );

  return {
    state,
    dispatch,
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
  };
}
