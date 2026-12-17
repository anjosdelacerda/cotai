"use client";

import Link from "next/link";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import Separado from "@/components/Separado";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import type { EtapaFunil } from "@/features/negociacoes/types";
import { cotacaoVencida, proximoPasso, textoDaMensalidade, textoDoTempoNaEtapa } from "../funil";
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
}

/**
 * O cartão inteiro abre a negociação: o link do nome se estica por cima do cartão (after:inset-0).
 * Os botões do rodapé ficam acima dele (relative z-10), então nunca abrem a negociação sem querer.
 */
export default function CartaoNegociacao({
  negociacao,
  agora,
  hoje,
  mostrarVendedor,
  aoMover,
  movendo,
}: CartaoNegociacaoProps) {
  const { cliente, veiculo } = negociacao;
  const vencida = cotacaoVencida(negociacao, hoje);
  const plano = negociacao.ultima_cotacao?.plano ?? null;
  const passo = proximoPasso(negociacao.etapa);

  return (
    <Paper
      component="article"
      variant="outlined"
      aria-busy={movendo}
      className={`relative flex h-full min-w-0 flex-col gap-4 p-4 transition-colors hover:border-primary ${
        movendo ? "opacity-60" : ""
      }`}
    >
      <div className="flex flex-col gap-1">
        <Typography variant="h6" component="h3" className="font-bold leading-snug break-words">
          <Link
            href={`/negociacoes/${negociacao.id}`}
            className="text-inherit no-underline outline-offset-4 after:absolute after:inset-0 after:content-[''] focus-visible:outline-2"
          >
            {cliente.nome}
          </Link>
        </Typography>
        <Typography variant="body2" color="text.secondary" className="break-words">
          <Separado partes={[veiculo.marca, veiculo.modelo, veiculo.ano_modelo ?? "ano não informado"]} />
        </Typography>
      </div>

      <div className="flex flex-col">
        {plano ? (
          <>
            <Typography variant="h5" component="p" color="primary" className="font-bold">
              {formatarReais(plano.mensalidade_final_centavos)}
              <Typography component="span" variant="body2" color="text.secondary">
                /mês
              </Typography>
            </Typography>
            <Typography variant="body2" color="text.secondary" className="break-words">
              Plano {plano.nome}
            </Typography>
          </>
        ) : (
          <Typography variant="body2" className="font-medium">
            {textoDaMensalidade(negociacao)}
          </Typography>
        )}
      </div>

      <div className="flex flex-col items-start gap-1">
        <Typography variant="caption" color="text.secondary" className="break-words">
          <Separado
            partes={[
              textoDoTempoNaEtapa(negociacao.etapa_mudou_em, agora),
              mostrarVendedor && (negociacao.vendedor.nome ?? "Vendedor sem nome"),
            ]}
          />
        </Typography>
        {vencida && <Chip size="small" color="warning" variant="outlined" label="Cotação vencida" />}
      </div>

      {/* mt-auto: o rodapé fica no fim, e os cartões da mesma linha alinham. */}
      <div className="relative z-10 mt-auto flex flex-wrap gap-2">
        {passo ? (
          <>
            <Button
              variant="contained"
              size="small"
              className="min-w-0 flex-1"
              onClick={() => aoMover(passo.destino)}
              disabled={movendo}
              aria-label={`${passo.rotulo}: ${cliente.nome}`}
            >
              {passo.rotulo}
            </Button>
            <MoverPara
              etapaAtual={negociacao.etapa}
              excluir={[passo.destino]}
              aoEscolher={aoMover}
              desativado={movendo}
              rotulo="Mais"
              descricao={`outras etapas para ${cliente.nome}`}
            />
          </>
        ) : (
          <MoverPara
            etapaAtual={negociacao.etapa}
            aoEscolher={aoMover}
            desativado={movendo}
            descricao={cliente.nome}
            larguraTotal
          />
        )}
      </div>
    </Paper>
  );
}
