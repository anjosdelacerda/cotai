"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Snackbar from "@mui/material/Snackbar";
import Typography from "@mui/material/Typography";
import ContentCopyRounded from "@mui/icons-material/ContentCopyRounded";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import WhatsApp from "@mui/icons-material/WhatsApp";
import { formatarData } from "@/features/cotacoes/formatos";
import { useRegistrarEnvio } from "../hooks/useRegistrarEnvio";
import { caminhoDaProposta, mensagemParaOCliente } from "../textos";
import { linkDoWhatsApp } from "../whatsapp";

const DURACAO_DO_AVISO_MS = 5000;

interface BotoesDaPropostaProps {
  cotacaoId: string;
  codigoPublico: string;
  nomeDoCliente: string;
  /** Do cadastro do cliente da negociação. */
  celularDoCliente: string;
  /** "Hyundai Creta 2018". */
  veiculo: string;
  /** AAAA-MM-DD. */
  validaAte: string;
  vencida: boolean;
}

interface Aviso {
  tipo: "sucesso" | "erro";
  texto: string;
}

/** O link com o endereço em que o app está aberto: funciona na Vercel e local sem configurar nada. */
function linkCompleto(codigo: string): string {
  return `${window.location.origin}${caminhoDaProposta(codigo)}`;
}

/** Enviar pelo WhatsApp, copiar o link e ver a proposta. Só para cotação com planos. */
export default function BotoesDaProposta({
  cotacaoId,
  codigoPublico,
  nomeDoCliente,
  celularDoCliente,
  veiculo,
  validaAte,
  vencida,
}: BotoesDaPropostaProps) {
  const registrar = useRegistrarEnvio();
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const podeEnviar = linkDoWhatsApp(celularDoCliente, "") !== null;

  const enviar = () => {
    const mensagem = mensagemParaOCliente({ nomeDoCliente, veiculo, link: linkCompleto(codigoPublico), validaAte });
    const link = linkDoWhatsApp(celularDoCliente, mensagem);
    if (link === null) return;
    // Abre no próprio clique (senão o navegador bloqueia) e só depois registra.
    window.open(link, "_blank", "noopener,noreferrer");
    registrar.mutate(cotacaoId, {
      onSuccess: () => setAviso({ tipo: "sucesso", texto: "Envio registrado" }),
      onError: (erro) => setAviso({ tipo: "erro", texto: `Não deu para registrar o envio: ${erro.mensagem}` }),
    });
  };

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(linkCompleto(codigoPublico));
      setAviso({ tipo: "sucesso", texto: "Link copiado" });
    } catch {
      setAviso({ tipo: "erro", texto: "Não deu para copiar. Abra a proposta e copie o endereço." });
    }
  };

  return (
    <section aria-label="Proposta" className="flex flex-col gap-2">
      {vencida && (
        <Alert severity="warning">
          Esta cotação venceu em {formatarData(validaAte)}. Para enviar ao cliente, gere uma nova cotação na negociação.
        </Alert>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        {!vencida && (
          <Button variant="contained" startIcon={<WhatsApp />} onClick={enviar} disabled={!podeEnviar}>
            Enviar pelo WhatsApp
          </Button>
        )}
        <Button variant="outlined" startIcon={<ContentCopyRounded />} onClick={copiar}>
          Copiar link
        </Button>
        <Button
          variant="outlined"
          startIcon={<OpenInNewRounded />}
          href={caminhoDaProposta(codigoPublico)}
          target="_blank"
          rel="noopener noreferrer"
        >
          Ver proposta
        </Button>
      </div>
      {!vencida && !podeEnviar && (
        <Typography variant="caption" color="error">
          O celular do cliente não serve para o WhatsApp. Corrija o cadastro na negociação.
        </Typography>
      )}

      <Snackbar
        open={aviso !== null}
        autoHideDuration={DURACAO_DO_AVISO_MS}
        onClose={(_evento, motivo) => {
          if (motivo !== "clickaway") setAviso(null);
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        // No celular, fica acima da barra de navegação de baixo.
        sx={{ bottom: { xs: "calc(4rem + env(safe-area-inset-bottom) + 0.5rem)", md: "1.5rem" } }}
      >
        {aviso ? (
          <Alert severity={aviso.tipo === "sucesso" ? "success" : "error"} variant="filled" onClose={() => setAviso(null)}>
            {aviso.texto}
          </Alert>
        ) : undefined}
      </Snackbar>
    </section>
  );
}
