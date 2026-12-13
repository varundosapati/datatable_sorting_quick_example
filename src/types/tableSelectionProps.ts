import {CSSProperties, ReactNode} from "react";

export type TableSectionProps = {
  title: string;
  information: string;
  csvFilename: string;
  columns: any[];
  rows: any[];
  /** Rows to export, or a function (sync or async) that returns them, e.g. to load every batch. */
  csvRows: any[] | (() => any[] | Promise<any[]>);
  /** Replaces the default DataTable (e.g. a paged BlotterTable with its own footer). */
  tableSlot?: ReactNode;
  pageSize?: number;
  dense?: boolean;
  onRowClick?: (row: any) => void;
  getRowStyle?: (row: any) => CSSProperties;
  wrapStyle?: CSSProperties;
  actionAsDiv?: boolean;
};
