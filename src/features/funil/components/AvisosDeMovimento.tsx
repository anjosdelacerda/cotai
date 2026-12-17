"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Snackbar from "@mui/material/Snackbar";
import { PERGUNTA_VENDA_SEM_PLANOS } from "../funil";
import type { EtapaFunil } from "@/features/negociacoes/types";
import type { MovimentoDeEtapa } from "../hooks/useMovimentoDeEtapa";

/** Tempo que o aviso "Movida para ..." fica na tela. */
const DURACAO_DO_AVISO_MS = 6000;

interface AvisosDeMovimentoProps {
  movimento: MovimentoDeEtapa;
  /** Onde o aviso aparece: embaixo (funil) ou no topo (negociação, que tem a barra de gerar embaixo). */
  posicao?: "embaixo" | "topo";
  /** No funil: "Ver" leva para a etapa de destino. */
  aoVer?: (etapa: EtapaFunil) => void;
}

/** A confirmação de Venda e o aviso depois de mover, com Desfazer. Um por tela. */
export default function AvisosDeMovimento({ movimento, posicao = "embaixo", aoVer }: AvisosDeMovimentoProps) {
  const { pendente, aviso } = movimento;

  return (
    <>
      <Dialog open={pendente !== null} onClose={movimento.cancelar} aria-labelledby="titulo-confirmar-venda">
        <DialogTitle id="titulo-confirmar-venda">Marcar como venda?</DialogTitle>
        <DialogContent>
          <DialogContentText>{PERGUNTA_VENDA_SEM_PLANOS}</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={movimento.cancelar}>Cancelar</Button>
          <Button variant="contained" onClick={movimento.confirmar} autoFocus>
            Marcar como venda
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={aviso !== null}
        autoHideDuration={DURACAO_DO_AVISO_MS}
        onClose={(_evento, motivo) => {
          if (motivo !== "clickaway") movimento.fecharAviso();
        }}
        anchorOrigin={{ vertical: posicao === "topo" ? "top" : "bottom", horizontal: "center" }}
        // No celular, fica acima da barra de navegação de baixo (ou abaixo da barra do topo).
        sx={
          posicao === "topo"
            ? { top: { xs: "calc(4rem + 0.5rem)", md: "1.5rem" } }
            : { bottom: { xs: "calc(4rem + env(safe-area-inset-bottom) + 0.5rem)", md: "1.5rem" } }
        }
      >
        {aviso ? (
          <Alert
            severity={aviso.tipo === "sucesso" ? "success" : "error"}
            variant="filled"
            onClose={movimento.fecharAviso}
            action={
              <>
                {aoVer && aviso.destino && aviso.tipo === "sucesso" && (
                  <Button
                    color="inherit"
                    size="small"
                    onClick={() => {
                      if (aviso.destino) aoVer(aviso.destino);
                      movimento.fecharAviso();
                    }}
                  >
                    Ver
                  </Button>
                )}
                {aviso.desfazer && (
                  <Button color="inherit" size="small" onClick={movimento.desfazer}>
                    Desfazer
                  </Button>
                )}
              </>
            }
          >
            {aviso.texto}
          </Alert>
        ) : undefined}
      </Snackbar>
    </>
  );
}
