"use client";

import { useState } from "react";
import { ROTULO_DA_ETAPA, type EtapaFunil } from "@/features/negociacoes/types";
import { pedeConfirmacao } from "../funil";
import { useMoverEtapa } from "./useFunil";

/** O mínimo que o movimento precisa saber da negociação. */
export interface NegociacaoParaMover {
  id: string;
  etapa: EtapaFunil;
  tem_cotacao_com_planos: boolean;
}

export interface AvisoDeMovimento {
  tipo: "sucesso" | "erro";
  texto: string;
  /** Para onde o "Desfazer" leva de volta. */
  desfazer: { id: string; etapa: EtapaFunil } | null;
  /** Etapa para onde a negociação foi (o "Ver" leva até ela). */
  destino: EtapaFunil | null;
}

export interface MovimentoDeEtapa {
  /** Pede para mover: se for Venda sem cotação com planos, pergunta antes. */
  pedir: (negociacao: NegociacaoParaMover, destino: EtapaFunil) => void;
  /** Movimento esperando confirmação. */
  pendente: { negociacao: NegociacaoParaMover; destino: EtapaFunil } | null;
  confirmar: () => void;
  cancelar: () => void;
  aviso: AvisoDeMovimento | null;
  fecharAviso: () => void;
  desfazer: () => void;
  /** Negociação com movimento a caminho do servidor. */
  movendoId: string | null;
}

/**
 * O "Mover para" do funil e da negociação, com a mesma regra: confirmação para Venda sem cotação
 * com planos, mudança na hora, "Movida para ..." com Desfazer, e a mensagem se o servidor recusar.
 * A tela mostra a confirmação e o aviso com AvisosDeMovimento.
 */
export function useMovimentoDeEtapa(): MovimentoDeEtapa {
  const mover = useMoverEtapa();
  const [pendente, setPendente] = useState<MovimentoDeEtapa["pendente"]>(null);
  const [aviso, setAviso] = useState<AvisoDeMovimento | null>(null);

  const executar = (id: string, de: EtapaFunil, para: EtapaFunil, podeDesfazer: boolean) => {
    setAviso(null);
    mover.mutate(
      { id, etapa: para },
      {
        onSuccess: () =>
          setAviso({
            tipo: "sucesso",
            texto: podeDesfazer ? `Movida para ${ROTULO_DA_ETAPA[para]}` : `Voltou para ${ROTULO_DA_ETAPA[para]}`,
            desfazer: podeDesfazer ? { id, etapa: de } : null,
            destino: para,
          }),
        onError: (erro) => setAviso({ tipo: "erro", texto: erro.mensagem, desfazer: null, destino: null }),
      },
    );
  };

  return {
    pedir: (negociacao, destino) => {
      if (destino === negociacao.etapa) return;
      if (pedeConfirmacao(destino, negociacao.tem_cotacao_com_planos)) setPendente({ negociacao, destino });
      else executar(negociacao.id, negociacao.etapa, destino, true);
    },
    pendente,
    confirmar: () => {
      if (!pendente) return;
      setPendente(null);
      executar(pendente.negociacao.id, pendente.negociacao.etapa, pendente.destino, true);
    },
    cancelar: () => setPendente(null),
    aviso,
    fecharAviso: () => setAviso(null),
    desfazer: () => {
      const volta = aviso?.desfazer;
      if (!volta) return;
      // A volta não oferece outro Desfazer.
      executar(volta.id, volta.etapa, volta.etapa, false);
    },
    movendoId: mover.isPending ? mover.variables.id : null,
  };
}
