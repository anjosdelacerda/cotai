"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ErroApi } from "@/services/http";
import { negociacoesService, type CorrecaoNegociacao } from "@/services/negociacoes.service";
import type { DadosNegociacao, Negociacao, NegociacaoCriada } from "../types";
import { atualizarListas, chaveDaNegociacao } from "./chaves";

export { chaveDaNegociacao };

export function useNegociacao(id: string) {
  return useQuery<Negociacao, ErroApi>({
    queryKey: chaveDaNegociacao(id),
    queryFn: () => negociacoesService.ler(id),
  });
}

export function useCriarNegociacao() {
  const clienteConsultas = useQueryClient();
  return useMutation<NegociacaoCriada, ErroApi, DadosNegociacao>({
    mutationFn: negociacoesService.criar,
    onSuccess: () => atualizarListas(clienteConsultas),
  });
}

export function useCorrigirNegociacao(id: string) {
  const clienteConsultas = useQueryClient();
  return useMutation<Negociacao, ErroApi, CorrecaoNegociacao>({
    mutationFn: (correcao) => negociacoesService.corrigir(id, correcao),
    onSuccess: (negociacao) => {
      clienteConsultas.setQueryData(chaveDaNegociacao(id), negociacao);
      return atualizarListas(clienteConsultas);
    },
  });
}
