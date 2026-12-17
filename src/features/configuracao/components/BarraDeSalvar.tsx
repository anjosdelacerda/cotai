"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";

interface BarraDeSalvarProps {
  sujo: boolean;
  salvando: boolean;
  erro: string | null;
  aoSalvar: () => void;
  aoDescartar: () => void;
}

export default function BarraDeSalvar({ sujo, salvando, erro, aoSalvar, aoDescartar }: BarraDeSalvarProps) {
  return (
    <Paper
      elevation={3}
      className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom)+0.5rem)] z-10 mt-2 flex flex-col gap-2 p-3 md:bottom-4"
    >
      {erro && (
        <Alert severity="error" role="alert">
          {erro}
        </Alert>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Typography variant="body2" color={sujo ? "warning.main" : "text.secondary"} role="status">
          {sujo ? "Há mudanças não salvas." : "Tudo salvo."}
        </Typography>
        <div className="flex flex-nowrap gap-2">
          <Button onClick={aoDescartar} disabled={!sujo || salvando}>
            Descartar
          </Button>
          <Button variant="contained" onClick={aoSalvar} disabled={!sujo || salvando}>
            {salvando ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </div>
    </Paper>
  );
}
