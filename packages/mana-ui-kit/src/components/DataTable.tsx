import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { Spinner } from "./Spinner";

export interface DataTableColumn<T> {
  key: string;
  header: ReactNode;
  cell?: (row: T, rowIndex: number) => ReactNode;
  /** @deprecated alias for `cell` */
  render?: (row: T, rowIndex: number) => ReactNode;
  className?: string;
  headerClassName?: string;
  align?: "left" | "center" | "right";
}

export interface DataTableProps<T> {
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowId?: (row: T, index: number) => string | number;
  loading?: boolean;
  emptyState?: ReactNode;
  onRowClick?: (row: T) => void;
  caption?: string;
  className?: string;
}

const ALIGN_CLASSES = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
} as const;

export function DataTable<T>({
  columns,
  rows,
  getRowId,
  loading = false,
  emptyState,
  onRowClick,
  caption,
  className,
}: DataTableProps<T>) {
  return (
    <div className={cn("w-full overflow-x-auto rounded-xl border border-[var(--border)] bg-[var(--card)]", className)}>
      <table className="w-full border-collapse text-sm">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead className="bg-[var(--muted)]/60">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  "whitespace-nowrap px-4 py-3 text-xs font-semibold uppercase tracking-wide text-[var(--muted-foreground)]",
                  ALIGN_CLASSES[column.align ?? "left"],
                  column.headerClassName,
                )}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center">
                <Spinner label="Loading…" className="justify-center" />
              </td>
            </tr>
          ) : rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-sm text-[var(--muted-foreground)]">
                {emptyState ?? "No records found."}
              </td>
            </tr>
          ) : (
            rows.map((row, rowIndex) => {
              const id = getRowId ? getRowId(row, rowIndex) : rowIndex;
              return (
                <tr
                  key={id}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={cn(
                    "border-t border-[var(--border)] transition-colors",
                    onRowClick && "cursor-pointer hover:bg-[var(--muted)]/40",
                  )}
                >
                  {columns.map((column) => {
                    const renderer = column.cell ?? column.render;
                    return (
                      <td
                        key={column.key}
                        className={cn(
                          "px-4 py-3 text-[var(--foreground)]",
                          ALIGN_CLASSES[column.align ?? "left"],
                          column.className,
                        )}
                      >
                        {renderer ? renderer(row, rowIndex) : ((row as Record<string, unknown>)[column.key] as ReactNode)}
                      </td>
                    );
                  })}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
