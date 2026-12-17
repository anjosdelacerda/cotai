import { createTheme } from "@mui/material/styles";
import { ptBR } from "@mui/material/locale";

const ALVO_DE_TOQUE = 44;

export const tema = createTheme(
  {
    cssVariables: true,
    palette: {
      mode: "light",
      primary: { main: "#0B5D46", dark: "#07402F", contrastText: "#FFFFFF" },
      secondary: { main: "#2B3A42", contrastText: "#FFFFFF" },
      error: { main: "#B42318", contrastText: "#FFFFFF" },
      warning: { main: "#8A4B00", contrastText: "#FFFFFF" },
      success: { main: "#1E7A3E", contrastText: "#FFFFFF" },
      info: { main: "#3B5260", contrastText: "#FFFFFF" },
      background: { default: "#F4F7F5", paper: "#FFFFFF" },
      text: { primary: "#14211C", secondary: "#4A5A53" },
      divider: "#DCE3DF",
    },
    shape: { borderRadius: 8 },
    typography: {
      fontFamily: "var(--font-overpass), system-ui, sans-serif",
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: { root: { minHeight: ALVO_DE_TOQUE } },
      },
      MuiIconButton: {
        styleOverrides: { root: { minWidth: ALVO_DE_TOQUE, minHeight: ALVO_DE_TOQUE } },
      },
      MuiListItemButton: {
        styleOverrides: { root: { minHeight: ALVO_DE_TOQUE } },
      },
      MuiBottomNavigationAction: {
        styleOverrides: { root: { minHeight: ALVO_DE_TOQUE, minWidth: 0 } },
      },
    },
  },
  ptBR,
);
