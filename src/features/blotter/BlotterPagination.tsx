import { ChevronLeft, ChevronRight } from "lucide-react";
import type { CSSProperties } from "react";
import type { useBlotterPagination } from "./hooks";
import { pageWindow } from "./paginationUtils";

type Pagination = ReturnType<typeof useBlotterPagination>;

const FOOTER: CSSProperties = {
  display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8,
  padding: "12px 16px", borderTop: "1px solid #e5e7eb", background: "#ffffff", fontSize: 14, color: "#4b5563",
};

const button = (disabled: boolean, active = false): CSSProperties => ({
  padding: "6px 10px", border: "1px solid #e5e7eb", borderRadius: "6px", minWidth: 34,
  background: active ? "#e5e7eb" : disabled ? "#f9fafb" : "#ffffff",
  cursor: disabled ? "not-allowed" : "pointer",
  color: disabled ? "#9ca3af" : "#374151",
  fontWeight: active ? 600 : 400,
});

/**
 * Footer for a blotter. No total is ever shown: only the visible record range and whether
 * more data is available. Only pages that exist (loaded) can be selected.
 */
export function BlotterPagination({ pagination: p }: { pagination: Pagination }) {
  const navigating = p.status === "navigating";
  const empty = p.status === "empty";
  const hasRows = p.rows.length > 0;

  let summary: string;
  if (empty) summary = "No records";
  else if (!hasRows) summary = p.status === "error" ? "Unable to load records" : "Loading…";
  else summary = `Showing ${p.range.from}–${p.range.to} | ${p.hasMore ? "More records available" : "End of data"}`;
  if (navigating) summary += " | Loading…";

  return (
    <div>
      {p.notice && (
        <div role="status" style={{ ...FOOTER, background: "#eff6ff", color: "#1d4ed8" }}>
          <span>{p.notice}</span>
          <button type="button" onClick={p.dismissNotice} aria-label="Dismiss notice" style={button(false)}>×</button>
        </div>
      )}
      {p.error && (
        <div role="alert" style={{ ...FOOTER, background: "#fef2f2", color: "#b91c1c" }}>
          <span>{p.error}</span>
          <button type="button" onClick={p.retry} style={button(false)}>Retry</button>
        </div>
      )}
      <nav aria-label="Pagination" style={FOOTER}>
        <span role="status" aria-live="polite">
          {summary}
          {p.sort ? " | Sorted within this page" : ""}
        </span>
        {!empty && p.lastAvailablePage > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <button
              type="button" aria-label="Previous page" onClick={p.previous}
              disabled={!p.canGoPrevious || navigating} style={button(!p.canGoPrevious || navigating)}
            >
              <ChevronLeft size={18} />
            </button>
            {pageWindow(p.page, p.lastAvailablePage).map((entry, i) =>
              entry === "gap" ? (
                <span key={`gap-${i}`} aria-hidden="true" style={{ padding: "0 4px" }}>…</span>
              ) : (
                <button
                  key={entry} type="button" aria-label={`Page ${entry}`}
                  aria-current={entry === p.page ? "page" : undefined}
                  onClick={() => p.goToPage(entry)} disabled={navigating}
                  style={button(navigating, entry === p.page)}
                >
                  {entry}
                </button>
              )
            )}
            <button
              type="button" aria-label="Next page" onClick={p.next}
              disabled={!p.canGoNext || navigating} style={button(!p.canGoNext || navigating)}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </nav>
    </div>
  );
}
