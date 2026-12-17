"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import { tema } from "@/theme/theme";

interface ProvedorTemaProps {
  children: ReactNode;
}

export default function ProvedorTema({ children }: ProvedorTemaProps) {
  return (
    <ThemeProvider theme={tema}>
      <CssBaseline />
      {children}
    </ThemeProvider>
  );
}
