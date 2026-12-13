import { irisColor } from "./irisColor";

export const irisFont = {
  openSans: "Open Sans",
}

export const irisFontWeight = {
  normal: 400,
  semiBold: 600,
  bold: 700,
}

export interface TextStyle {
  fontFamily: string;
  fontWeight: number;
  color: string;
}

export const irisBodyTextStyle: TextStyle = {
  fontFamily: irisFont.openSans,
  fontWeight: irisFontWeight.semiBold,
  color: irisColor.darkGray,
}
