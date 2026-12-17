"use client";

import Link from "next/link";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Separado from "@/components/Separado";
import type { EtapaFunil } from "@/features/negociacoes/types";
import { cotacaoVencida, textoDaMensalidade, textoDoTempoNaEtapa } from "../funil";
import type { NegociacaoNoFunil } from "../types";
import MoverPara from "./MoverPara";

interface CartaoNegociacaoProps {
  negociacao: NegociacaoNoFunil;
  agora: number;
  /** Hoje em São Paulo (AAAA-MM-DD), para saber se a cotação venceu. */
  hoje: string;
  mostrarVendedor: boolean;
  aoMover: (destino: EtapaFunil) => void;
  movendo: boolean;
  /** No desktop o cartão pode ser arrastado para outra coluna. */
  arrastavel?: boolean;
  aoComecarArrastar?: () => void;
  aoTerminarArrastar?: () => void;
}

export default function CartaoNegociacao({
  negociacao,
  agora,
  hoje,
  mostrarVendedor,
  aoMover,
  movendo,
  arrastavel = false,
  aoComecarArrastar,
  aoTerminarArrastar,
}: CartaoNegociacaoProps) {
  const { cliente, veiculo } = negociacao;
  const vencida = cotacaoVencida(negociacao, hoje);
  const plano = negociacao.ultima_cotacao?.plano;

  return (
    <Paper
      component="article"
      variant="outlined"
      aria-busy={movendo}
      className={`flex min-w-0 flex-col gap-2 p-2.5 ${arrastavel ? "cursor-grab active:cursor-grabbing" : ""} ${movendo ? "opacity-60" : ""}`}
      draggable={arrastavel}
      onDragStart={(evento) => {
        evento.dataTransfer.setData("text/plain", negociacao.id);
        evento.dataTransfer.effectAllowed = "move";
        aoComecarArrastar?.();
      }}
      onDragEnd={aoTerminarArrastar}
    >
      {/* O link não é arrastável sozinho: quem arrasta é o cartão. */}
      <Link
        href={`/negociacoes/${negociacao.id}`}
        draggable={false}
        className="flex flex-col gap-1 rounded text-inherit no-underline outline-offset-2 focus-visible:outline-2"
      >
        <Typography variant="subtitle2" component="h3" className="font-bold break-words">
          {cliente.nome}
        </Typography>
        <Typography variant="body2" color="text.secondary" className="break-words">
          <Separado partes={[veiculo.marca, veiculo.modelo, veiculo.ano_modelo ?? "ano não informado"]} />
        </Typography>
        <Typography variant="body2" className="font-medium break-words">
          {plano ? <Separado partes={[plano.nome, textoDaMensalidade(negociacao)]} /> : textoDaMensalidade(negociacao)}
        </Typography>
        <Typography variant="caption" color="text.secondary" className="break-words">
          <Separado
            partes={[
              textoDoTempoNaEtapa(negociacao.etapa_mudou_em, agora),
              mostrarVendedor && (negociacao.vendedor.nome ?? "Vendedor sem nome"),
            ]}
          />
        </Typography>
      </Link>
      {vencida && (
        <Chip size="small" color="warning" variant="outlined" label="Cotação vencida" className="self-start" />
      )}
      <MoverPara
        etapaAtual={negociacao.etapa}
        aoEscolher={aoMover}
        desativado={movendo}
        descricao={cliente.nome}
        larguraTotal
      />
    </Paper>
  );
}
