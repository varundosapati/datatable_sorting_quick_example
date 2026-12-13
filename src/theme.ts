import { createTheme } from "@mui/material/styles";
import { irisFont, irisFontWeight } from "./styles/iris-style/irisFont";


const theme = createTheme({
  components: {
    MuiFormHelperText: {
      styleOverrides: {
        root: {
          fontFamily: irisFont.openSans,
          fontWeight: irisFontWeight.semiBold,
          fontSize: "14px",
          // whiteSpace: "nowrap",
          // marginLeft: 0,
          paddingLeft: .5,
        },
      },
    },
  },
});

export default theme;
