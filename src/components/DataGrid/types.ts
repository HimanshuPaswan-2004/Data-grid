/**
 * Data Grid types – column/row schema supporting renderers, editors, validators, metadata.
 */

import type { ComponentType, ReactNode } from "react";

export type SortDirection = "asc" | "desc";

export interface SortState {
  key: string;
  dir: SortDirection;
  priority: number;
}

export type CellRendererProps<T> = {
  value: unknown;
  row: T;
  rowIndex: number;
  columnId: string;
};

export type CellEditorProps<T> = {
  value: unknown;
  row: T;
  rowIndex: number;
  columnId: string;
  onSave: (value: unknown) => void;
  onCancel: () => void;
};

export type AsyncValidator = (
  value: unknown,
  row: Record<string, unknown>,
  columnId: string
) => Promise<{ valid: boolean; message?: string }>;

export interface ColumnDef<T = Record<string, unknown>> {
  id: string;
  header: string;
  accessor: keyof T | ((row: T) => unknown);
  width: number;
  minWidth: number;
  pinned?: "left" | "right";
  visible: boolean;
  sortable: boolean;
  resizable: boolean;
  /** Custom renderer for display. Default: String(value) */
  renderer?: (props: CellRendererProps<T>) => ReactNode;
  /** In-cell editor component. If absent, cell is read-only. */
  editor?: ComponentType<CellEditorProps<T>>;
  /** Async validator for edits. Simulated delay/failure for demo. */
  validator?: AsyncValidator;
  /** Metadata for custom behavior */
  meta?: Record<string, unknown>;
}

export interface ColumnState {
  id: string;
  width: number;
  order: number;
  visible: boolean;
}

export interface EditState {
  rowIndex: number;
  columnId: string;
  previousValue: unknown;
  pendingValue: unknown;
  isvalidating?: boolean;
  error?: string;
}

export type UndoAction =
  | { type: "column_resize"; columnId: string; prevWidth: number }
  | { type: "column_reorder"; columnId: string; prevOrder: number }
  | { type: "column_visibility"; columnId: string; prevVisible: boolean }
  | { type: "cell_edit"; dataIndex: number; columnId: string; prevValue: unknown };
