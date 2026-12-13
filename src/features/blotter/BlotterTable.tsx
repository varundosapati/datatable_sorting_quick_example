import { memo, useMemo, type CSSProperties } from "react";
import DataTable, { type Column } from "../../components/DataTableNew";
import { BlotterPagination } from "./BlotterPagination";
import { useBlotterPagination } from "./hooks";
import { toQuoteRows, type QuoteTableRow } from "./quoteRows";
import type { Criteria } from "./types";

/**
 * The existing DataTable showing the (at most 20) rows of the current page, with no
 * built-in footer (pageSize omitted), plus the blotter footer. `criteria` must be memoized.
 * Sorting applies within the visible page only (the footer says so).
 */
export const BlotterTable = memo(function BlotterTable({
  blotterId, criteria, columns, getRowStyle, dense = true,
}: {
  blotterId: string;
  criteria: Criteria;
  columns: Column<QuoteTableRow>[];
  getRowStyle?: (row: QuoteTableRow) => CSSProperties;
  dense?: boolean;
}) {
  const pagination = useBlotterPagination(blotterId, criteria);
  const rows = useMemo(() => toQuoteRows(pagination.rows), [pagination.rows]);

  return (
    <>
      <DataTable
        dense={dense}
        columns={columns}
        rows={rows}
        getRowStyle={getRowStyle}
        getRowId={(row) => row.rowId}
        initialSort={pagination.sort}
        onSortChange={pagination.setSort}
      />
      <BlotterPagination pagination={pagination} />
    </>
  );
});
