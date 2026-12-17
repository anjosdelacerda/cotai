"use client";

import type { ReactNode } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";

interface ConfirmarAcaoProps {
  titulo: string;
  children: ReactNode;
  rotuloDoConfirmar: string;
  rotuloDoCancelar?: string;
  ocupado?: boolean;
  erro?: string | null;
  perigoso?: boolean;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}

export default function ConfirmarAcao({
  titulo,
  children,
  rotuloDoConfirmar,
  rotuloDoCancelar = "Cancelar",
  ocupado = false,
  erro = null,
  perigoso = false,
  aoConfirmar,
  aoCancelar,
}: ConfirmarAcaoProps) {
  return (
    <Dialog open onClose={ocupado ? undefined : aoCancelar} aria-labelledby="titulo-da-confirmacao" fullWidth maxWidth="xs">
      <DialogTitle id="titulo-da-confirmacao">{titulo}</DialogTitle>
      <DialogContent className="flex flex-col gap-3">
        <DialogContentText component="div">{children}</DialogContentText>
        {erro && (
          <Alert severity="error" role="alert">
            {erro}
          </Alert>
        )}
      </DialogContent>
      <DialogActions className="gap-2 px-6 py-3">
        <Button onClick={aoCancelar} disabled={ocupado}>
          {rotuloDoCancelar}
        </Button>
        <Button variant="contained" color={perigoso ? "error" : "primary"} onClick={aoConfirmar} disabled={ocupado}>
          {rotuloDoConfirmar}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
