"use client";

import { keepPreviousData, skipToken, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { atualizarListas, CHAVE_DAS_COTACOES, chaveDaNegociacao } from "@/features/negociacoes/hooks/chaves";
import type { ErroApi } from "@/services/http";
import { cotacoesService } from "@/services/cotacoes.service";
import type {
  CotacaoCriada,
  CotacaoGravada,
  CotacaoNaLista,
  PedidoCalculo,
  PedidoGerar,
  PedidoSimulacao,
  RespostaSimulacao,
  ResultadoCotacao,
} from "../types";

export function useCalculo(pedido: PedidoCalculo | null) {
  return useQuery<ResultadoCotacao, ErroApi>({
    queryKey: ["calculo", pedido],
    queryFn: pedido ? ({ signal }) => cotacoesService.calcular(pedido, signal) : skipToken,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useSimulacao(pedido: PedidoSimulacao | null) {
  return useQuery<RespostaSimulacao, ErroApi>({
    queryKey: ["simulacao", pedido],
    queryFn: pedido ? ({ signal }) => cotacoesService.simular(pedido, signal) : skipToken,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });
}

export function useGerarCotacao() {
  const clienteConsultas = useQueryClient();
  return useMutation<CotacaoCriada, ErroApi, PedidoGerar>({
    mutationFn: cotacoesService.gerar,
    onSuccess: (_criada, pedido) =>
      Promise.all([
        clienteConsultas.invalidateQueries({ queryKey: chaveDaNegociacao(pedido.negociacao_id) }),
        atualizarListas(clienteConsultas),
      ]),
  });
}

export function useCotacaoGravada(id: string | null) {
  return useQuery<CotacaoGravada, ErroApi>({
    queryKey: ["cotacao", id],
    queryFn: id ? () => cotacoesService.ler(id) : skipToken,
    staleTime: Infinity,
  });
}

export function useListaDeCotacoes() {
  return useQuery<CotacaoNaLista[], ErroApi>({
    queryKey: CHAVE_DAS_COTACOES,
    queryFn: cotacoesService.listar,
  });
}
