import type { ReactNode } from "react";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

interface BlocoFormularioProps {
  titulo: string;
  children: ReactNode;
}

export default function BlocoFormulario({ titulo, children }: BlocoFormularioProps) {
  return (
    <Paper component="section" variant="outlined" className="flex flex-col gap-4 p-4 sm:p-6">
      <Typography variant="subtitle1" component="h2" className="font-bold">
        {titulo}
      </Typography>
      {children}
    </Paper>
  );
}
