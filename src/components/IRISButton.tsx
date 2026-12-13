import React from "react";
import { Button } from "@mui/material";
import { irisColors } from "../styles/color";

function IRISButton({ children, stypeType = "type1", extraStyle, ...props }) {
  const styleMapping = {
    type1: {
      backgroundColor: irisColors.irisBlue,
      color: irisColors.white,
      hoverBackgroundColor: irisColors.secondaryBlue,
    },
    type2: {
      backgroundColor: irisColors.white,
      color: irisColors.irisBlue,
      borderColor: irisColors.irisBlue,
      borderWidth: "5px",
      borderStyle: "solid",
      borderRadius: "20px",
      boxShadow:
        `0 0 0 2px ${irisColors.irisBlue}`,
      hoverBackgroundColor: irisColors.lightGray,
    },
    type3: {
      backgroundColor: irisColors.mediumGray,
      color: irisColors.irisBlue,
      hoverBackgroundColor: irisColors.lightGray,
    },
  };

  const buttonStyle = {
    backgroundColor: styleMapping[stypeType].backgroundColor,
    color: styleMapping[stypeType].color,
    fontFamily: "Open Sans",
    fontWeight: "bold",
    textAlign: "center",
    padding: "0.5rem 1rem",
    // fontSize: '0.8rem',
    borderRadius: "20px",
    "&:hover": {
      backgroundColor: styleMapping[stypeType].hoverBackgroundColor,
    },
  };

  return (
    <Button
      {...props}
      sx={{ ...buttonStyle, ...extraStyle }}
      variant="contained"
      size="small"
      // fullWidth
      // disableElevation
    >
      {children}
    </Button>
  );
}

export default IRISButton;
