import {ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import React, { useEffect, useState, useRef } from "react";
import { font } from "../styles/typography";

 export type Column<T> = {
    key: string;
    header: string;
    render?: (row: T) => React.ReactNode;
    width?: number | string;
 };

  export type SortState<T> = { key: keyof T; dir: "asc" | "desc" };

  export type FetchNextPageFn<T> = (
    currentCount: number,
    pageSize: number
  ) => Promise<{ records: T[]; total: number }>;
 
  export default function DataTable<T extends Record<string, any>>({
     columns,
     rows: initialRows,
     dense,
     pageSize,
     getRowStyle,
     onRowClick,
     onFetchNextPage,
     initialTotal,
  }: {
     columns: Column<T>[];
     rows: T[];
     dense?: boolean;
     pageSize?: number;
     getRowStyle?: (row: any) => React.CSSProperties;
     onRowClick?: (row: T) => void;
     onFetchNextPage?: FetchNextPageFn<T>;
     /** Seed the server total from the initial load so the DataTable
      *  shows the correct page count before the first onFetchNextPage call. */
     initialTotal?: number;
  }) {
     const [rows, setRows] = useState<T[]>(initialRows);
     const [serverTotal, setServerTotal] = useState<number | null>(initialTotal ?? null);
     const [isFetching, setIsFetching] = useState(false);
     const fetchedUpTo = useRef(initialRows.length);

     // Keep local rows in sync when the parent rerenders with new initialRows
     useEffect(() => {
       setRows(initialRows);
       fetchedUpTo.current = initialRows.length;
       setServerTotal(initialTotal ?? null);
     }, [initialRows, initialTotal]);

     const [sortkey, setSortkey] = useState<keyof T | undefined>("id");
     const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
     const [currentPage, setCurrentPage] = useState(1);
 
     useEffect(() => {
       setCurrentPage(1);
     }, [sortkey, sortDir]);
 
       const handleSort = (key: keyof T) => {
     if (sortkey === key) {
       setSortDir(sortDir === "asc" ? "desc" : "asc");
     } else {
       setSortkey(key);
       setSortDir("asc");
     }
   };

   type DataTableProps = {
    columns: any[];
    rows: any[];
    pageSize?: number;
    dense?: boolean;
    getRowStyle?: (row: any) => React.CSSProperties;
    onRowClick?: (row: any) => void;
   }
 
   const sortedRows = sortkey !== undefined
     ? [...rows].sort((a, b) => {
         const aVal = a[sortkey];
         const bVal = b[sortkey];
         let cmp: number;
         if (typeof aVal === "number" && typeof bVal === "number") cmp = aVal - bVal;
         else cmp = String(aVal).localeCompare(String(bVal));
         return sortDir === "asc" ? cmp : -cmp;
       })
     : rows;

     // Total comes from server when available, otherwise local row count
     const knownTotal = serverTotal ?? sortedRows.length;
     const totalPages = pageSize ? Math.max(1, Math.ceil(knownTotal / pageSize)) : 1;
     const pageIndex  = Math.min(Math.max(1, currentPage), totalPages);

     const handlePageChange = async (next: number) => {
       if (!pageSize || next === pageIndex) return;
       const neededUpTo = next * pageSize;
       // If we need rows we haven't loaded yet and a fetcher is provided, fetch now
       if (onFetchNextPage && neededUpTo > fetchedUpTo.current && !isFetching) {
         setIsFetching(true);
         try {
           const { records, total } = await onFetchNextPage(fetchedUpTo.current, pageSize);
           setRows((prev) => [...prev, ...records]);
           setServerTotal(total);
           fetchedUpTo.current += records.length;
         } finally {
           setIsFetching(false);
         }
       }
       setCurrentPage(next);
     };

     const displayRows = pageSize
       ? sortedRows.slice((pageIndex - 1) * pageSize, pageIndex * pageSize)
       : sortedRows;
 
        return (
                    <div
      style={{
        overflow: "auto",
        background: "#ffffff",
        borderRadius: "8px",
        boxShadow:
          "0 1px 3px 0 rgba(0, 0, 0, 0.08), 0 1px 2px -1px rgba(0, 0, 0, 0.06)",
        border: "1px solid #e5e7eb",
      }}
    >
      <table
        style={{
          width: "max-content",
          minWidth: "100%",
          borderCollapse: "separate",
          borderSpacing: 0,
          fontSize: dense ? font.size.xs : font.size.sm,
          paddingLeft: "2px",
          paddingRight: "2px",
          paddingTop: "1px",
        }}
      >
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                onClick={() => handleSort(c.key as keyof T)}
                title={`Click to sort by ${c.header}`}
                style={{
                  textAlign: "left",
                  padding: dense ? "2px 2px" : "14px 16px",
                  color: "#ffffff",
                  backgroundColor: "#8d9ec7",
                  borderBottom: "1px solid #e5e7eb",
                  fontWeight: font.weight.semibold,
                  whiteSpace: "nowrap",
                  width: c.width,
                  textTransform: "uppercase",
                  fontSize: dense ? "0.6875rem" : font.size.xs,
                  letterSpacing: "0.05em",
                  cursor: "pointer",
                  userSelect: "none",
                }}
              >
                <div
                  style={{ display: "flex", alignItems: "center", gap: "8px" }}
                >
                  {c.header}
                  <span
                    style={{
                      display: "inline-flex",
                      flexDirection: "column",
                      gap: 0,
                      lineHeight: 0,
                      marginTop: "-1px",
                    }}
                  >
                    <ArrowUp
                      size={14}
                      color="#374151"
                      style={{
                        opacity:
                          sortkey === (c.key as any) && sortDir === "asc"
                            ? 1
                            : 0.35,
                      }}
                    />
                    <ArrowDown
                      size={14}
                      color="#374151"
                      style={{
                        opacity:
                          sortkey === (c.key as any) && sortDir === "desc"
                            ? 1
                            : 0.35,
                      }}
                    />
                  </span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayRows.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length}
                style={{
                  padding: "32px 16px",
                  color: "#6b7280",
                  textAlign: "center",
                  background: "#ffffff",
                }}
              >
                No data available.
              </td>
            </tr>
          ) : (
            displayRows.map((r, i) => {
              const rowStyle = getRowStyle ? getRowStyle(r) : {};
               const isHighlighted = !! rowStyle.backgroundColor;

              return (
              <tr
                key={i}
                style={{
                  ...rowStyle,
                  background: rowStyle.backgroundColor
                  ? rowStyle.backgroundColor
                  : i % 2 === 0 
                  ? "#ffffff" 
                  : "#f9fafb",
                  transition: "background-color 0.2s",
                  cursor: "pointer"
                }}
                onClick={() => onRowClick?.(r)}
                onMouseEnter={(e) => {
                  if (!isHighlighted) {
                  e.currentTarget.style.background = "#f3f4f6";
                  }
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background =
                    rowStyle.backgroundColor ||
                    (i % 2 === 0 ? "#ffffff" : "#f9fafb");
                }}
              >
                {columns.map((c) => (
                  <td
                    key={c.key}
                    style={{
                      padding: dense ? "10px 16px" : "14px 16px",
                      borderBottom:
                        i === displayRows.length - 1
                          ? "none"
                          : "1px solid #e5e7eb",
                      whiteSpace: "nowrap",
                      color: "#111827",
                    }}
                  >
                    {c.render ? c.render(r) : String(r[c.key] ?? "")}
                  </td>
                ))}
              </tr>
              );
  })
          )}
        </tbody>
      </table>
      {pageSize != null && totalPages > 1 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "12px 16px",
            borderTop: "1px solid #e5e7eb",
            background: "#ffffff",
            fontSize: font.size.sm,
            color: "#4b5563",
          }}
        >
          <span>
            {isFetching
              ? "Loading more records…"
              : `Showing ${(pageIndex - 1) * pageSize + 1}–${Math.min(pageIndex * pageSize, knownTotal)} of ${knownTotal}`}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
            <button
              type="button"
              onClick={() => handlePageChange(pageIndex - 1)}
              disabled={pageIndex <= 1 || isFetching}
              style={{
                padding: "6px 10px",
                border: "1px solid #e5e7eb",
                borderRadius: "6px",
                background: pageIndex <= 1 ? "#f9fafb" : "#ffffff",
                cursor: pageIndex <= 1 || isFetching ? "not-allowed" : "pointer",
                color: pageIndex <= 1 ? "#9ca3af" : "#374151",
              }}
            >
              <ChevronLeft size={18} />
            </button>
            <span style={{ padding: "0 12px", fontWeight: font.weight.medium }}>
              Page {pageIndex} of {totalPages}
            </span>
            <button
              type="button"
              onClick={() => handlePageChange(pageIndex + 1)}
              disabled={pageIndex >= totalPages || isFetching}
              style={{
                padding: "6px 10px",
                border: "1px solid #e5e7eb",
                borderRadius: "6px",
                background: pageIndex >= totalPages ? "#f9fafb" : "#ffffff",
                cursor: pageIndex >= totalPages || isFetching ? "not-allowed" : "pointer",
                color: pageIndex >= totalPages ? "#9ca3af" : "#374151",
              }}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
 
              );
 }
