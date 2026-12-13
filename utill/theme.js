import { Platform } from "react-native";

export const BRAND_NAVY = "#112743";
const SKY_BLUE = "#7EC1FE";

function accentColors(primary, primaryText) {
  return {
    primary,
    primaryText,
    inputColors: {
      cursorColor: primary,
      selectionHandleColor: primary,
      // Android paints this color behind the selected text.
      selectionColor: Platform.OS === "android" ? `${primary}40` : primary,
    },
  };
}

export const themes = {
  light: {
    ...accentColors(BRAND_NAVY, "#FFFFFF"),
    background: "#F5F6F8",
    backgroundSecondary: "#FFFFFF",
    text: "#14171A",
    textSecondary: "#68707D",
    danger: "#B23B36",
    border: "#E2E6EA",
    modalOverlay: "rgba(15, 23, 42, 0.48)",
    icon: "#4C5563",
    textInputBG: "#EEF1F4",
    cancelButtonBG: "#EEF1F4",
    cancelButtonText: "#14171A",
  },
  dark: {
    ...accentColors(SKY_BLUE, BRAND_NAVY),
    background: "#101214",
    backgroundSecondary: "#1A1D21",
    text: "#F7F8FA",
    textSecondary: "#A1A8B3",
    danger: "#F5958C",
    border: "#30343A",
    modalOverlay: "rgba(0, 0, 0, 0.72)",
    icon: "#A1A8B3",
    textInputBG: "#23272D",
    cancelButtonBG: "#23272D",
    cancelButtonText: "#fff",
  },
};
