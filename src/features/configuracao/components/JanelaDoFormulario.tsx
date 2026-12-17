"use client";

import type { FormEvent, ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";

interface JanelaDoFormularioProps {
  titulo: string;
  salvando: boolean;
  erro: string | null;
  aoFechar: () => void;
  aoSalvar: () => void;
  children: ReactNode;
}

export default function JanelaDoFormulario({ titulo, salvando, erro, aoFechar, aoSalvar, children }: JanelaDoFormularioProps) {
  const tema = useTheme();
  const celular = useMediaQuery(tema.breakpoints.down("sm"));
  const enviar = (evento: FormEvent) => {
    evento.preventDefault();
    aoSalvar();
  };

  return (
    <Dialog
      open
      fullScreen={celular}
      fullWidth
      maxWidth="sm"
      onClose={salvando ? undefined : aoFechar}
      aria-labelledby="titulo-do-formulario"
    >
      <form onSubmit={enviar} noValidate className="flex min-h-0 flex-1 flex-col">
        <DialogTitle id="titulo-do-formulario">{titulo}</DialogTitle>
        <DialogContent dividers className="flex flex-col gap-4">
          {erro && (
            <Alert severity="error" role="alert">
              {erro}
            </Alert>
          )}
          {children}
        </DialogContent>
        <DialogActions className="gap-2 px-6 py-3">
          <Button onClick={aoFechar} disabled={salvando}>
            Cancelar
          </Button>
          <Button type="submit" variant="contained" disabled={salvando}>
            {salvando ? "Salvando..." : "Salvar"}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}
