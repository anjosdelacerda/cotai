"use client";

import { useState } from "react";
import { ROTULO_DA_ETAPA, type EtapaFunil } from "@/features/negociacoes/types";
import { perguntaAntesDeMover, type PlanosParaVenda } from "../funil";
import { useMoverEtapa } from "./useFunil";

export interface NegociacaoParaMover extends PlanosParaVenda {
  id: string;
  etapa: EtapaFunil;
}

export interface AvisoDeMovimento {
  tipo: "sucesso" | "erro";
  texto: string;
  desfazer: { id: string; etapa: EtapaFunil } | null;
  destino: EtapaFunil | null;
}

export interface MovimentoDeEtapa {
  pedir: (negociacao: NegociacaoParaMover, destino: EtapaFunil) => void;
  pendente: { negociacao: NegociacaoParaMover; destino: EtapaFunil; pergunta: string } | null;
  confirmar: () => void;
  cancelar: () => void;
  aviso: AvisoDeMovimento | null;
  fecharAviso: () => void;
  desfazer: () => void;
  movendoId: string | null;
}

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
      const pergunta = perguntaAntesDeMover(destino, negociacao);
      if (pergunta) setPendente({ negociacao, destino, pergunta });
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
      executar(volta.id, volta.etapa, volta.etapa, false);
    },
    movendoId: mover.isPending ? mover.variables.id : null,
  };
}
