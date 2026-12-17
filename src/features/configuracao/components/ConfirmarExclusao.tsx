"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";

interface ConfirmarExclusaoProps {
  nome: string;
  excluindo: boolean;
  erro: string | null;
  aoConfirmar: () => void;
  aoFechar: () => void;
}

export default function ConfirmarExclusao({ nome, excluindo, erro, aoConfirmar, aoFechar }: ConfirmarExclusaoProps) {
  return (
    <Dialog open onClose={excluindo ? undefined : aoFechar} aria-labelledby="titulo-da-exclusao" fullWidth maxWidth="xs">
      <DialogTitle id="titulo-da-exclusao">Excluir {nome}?</DialogTitle>
      <DialogContent className="flex flex-col gap-3">
        <DialogContentText>
          Só dá para excluir o que não está em uso. As cotações já geradas não mudam.
        </DialogContentText>
        {erro && (
          <Alert severity="error" role="alert">
            {erro}
          </Alert>
        )}
      </DialogContent>
      <DialogActions className="gap-2 px-6 py-3">
        <Button onClick={aoFechar} disabled={excluindo}>
          {erro ? "Fechar" : "Cancelar"}
        </Button>
        {!erro && (
          <Button color="error" variant="contained" onClick={aoConfirmar} disabled={excluindo}>
            {excluindo ? "Excluindo..." : "Excluir"}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  );
}
