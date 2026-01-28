import { useEffect, useRef } from "react";
import type { CellEditorProps } from "./types";

export function DefaultTextEditor<T extends Record<string, unknown>>(
  props: CellEditorProps<T>
) {
  const { value, onSave, onCancel } = props;
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  return (
    <input
      ref={inputRef}
      type="text"
      className="w-full min-w-0 border-0 bg-transparent px-1 py-0.5 text-inherit outline-none focus:ring-1 focus:ring-blue-500"
      defaultValue={String(value ?? "")}
      onBlur={(e) => {
        const v = e.target.value;
        if (v !== String(value ?? "")) onSave(v);
        else onCancel();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          const v = e.currentTarget.value;
          onSave(v);
        } else if (e.key === "Escape") {
          e.preventDefault();
          onCancel();
        }
      }}
      aria-label="Edit cell"
    />
  );
}
