import {CSSProperties} from "react";

export type TableSectionProps = {
  title: string;
  information: string;
  csvFilename: string;
  columns: any[];
  rows: any[];
  csvRows: any[];
  pageSize?: number;
  dense?: boolean;
  onRowClick?: (row: any) => void;
  getRowStyle?: (row: any) => CSSProperties;
  wrapStyle?: CSSProperties;
  actionAsDiv?: boolean;
};
