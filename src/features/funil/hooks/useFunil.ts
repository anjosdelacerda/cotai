"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { atualizarListas, CHAVE_DO_FUNIL, chaveDaNegociacao } from "@/features/negociacoes/hooks/chaves";
import type { EtapaFunil, Negociacao } from "@/features/negociacoes/types";
import type { ErroApi } from "@/services/http";
import { negociacoesService } from "@/services/negociacoes.service";
import { moverNaLista } from "../funil";
import type { EtapaMudada, NegociacaoNoFunil } from "../types";

export function useNegociacoesDoFunil() {
  return useQuery<NegociacaoNoFunil[], ErroApi>({ queryKey: CHAVE_DO_FUNIL, queryFn: negociacoesService.listar });
}

export interface PedidoDeMovimento {
  id: string;
  etapa: EtapaFunil;
}

interface AntesDeMover {
  lista: NegociacaoNoFunil[] | undefined;
  detalhe: Negociacao | undefined;
}

/**
 * Muda a etapa na hora na tela (funil e negociação aberta). Se o servidor recusar, volta como estava.
 * No fim, busca de novo as listas e o Início.
 */
export function useMoverEtapa() {
  const clienteConsultas = useQueryClient();
  return useMutation<EtapaMudada, ErroApi, PedidoDeMovimento, AntesDeMover>({
    mutationFn: ({ id, etapa }) => negociacoesService.moverEtapa(id, etapa),
    onMutate: async ({ id, etapa }) => {
      await Promise.all([
        clienteConsultas.cancelQueries({ queryKey: CHAVE_DO_FUNIL }),
        clienteConsultas.cancelQueries({ queryKey: chaveDaNegociacao(id) }),
      ]);
      const lista = clienteConsultas.getQueryData<NegociacaoNoFunil[]>(CHAVE_DO_FUNIL);
      const detalhe = clienteConsultas.getQueryData<Negociacao>(chaveDaNegociacao(id));
      if (lista) clienteConsultas.setQueryData(CHAVE_DO_FUNIL, moverNaLista(lista, id, etapa, new Date().toISOString()));
      if (detalhe) clienteConsultas.setQueryData(chaveDaNegociacao(id), { ...detalhe, etapa });
      return { lista, detalhe };
    },
    onError: (_erro, { id }, antes) => {
      if (antes?.lista) clienteConsultas.setQueryData(CHAVE_DO_FUNIL, antes.lista);
      if (antes?.detalhe) clienteConsultas.setQueryData(chaveDaNegociacao(id), antes.detalhe);
    },
    onSettled: (_mudada, _erro, { id }) =>
      Promise.all([
        clienteConsultas.invalidateQueries({ queryKey: chaveDaNegociacao(id) }),
        atualizarListas(clienteConsultas),
      ]),
  });
}
