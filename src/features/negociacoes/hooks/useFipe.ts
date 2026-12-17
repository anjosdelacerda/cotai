"use client";

import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import type { TipoVeiculo } from "@/domain/cotacao/tipos";
import { fipeService } from "@/services/fipe.service";

/** A tabela FIPE muda uma vez por mês: guarda por um dia e não repete pedido à toa (limite diário). */
const UM_DIA = 24 * 60 * 60 * 1000;
const comuns = { staleTime: UM_DIA, gcTime: UM_DIA, retry: 1, refetchOnWindowFocus: false } as const;

export function useMarcasFipe(tipo: TipoVeiculo) {
  return useQuery({ queryKey: ["fipe", tipo, "marcas"], queryFn: () => fipeService.marcas(tipo), ...comuns });
}

export function useModelosFipe(tipo: TipoVeiculo, marca: string | null) {
  return useQuery({
    queryKey: ["fipe", tipo, "modelos", marca],
    queryFn: () => fipeService.modelos(tipo, marca ?? ""),
    enabled: marca !== null,
    ...comuns,
  });
}

export function useAnosFipe(tipo: TipoVeiculo, marca: string | null, modelo: string | null) {
  return useQuery({
    queryKey: ["fipe", tipo, "anos", marca, modelo],
    queryFn: () => fipeService.anos(tipo, marca ?? "", modelo ?? ""),
    enabled: marca !== null && modelo !== null,
    ...comuns,
  });
}

const opcoesDoValor = (tipo: TipoVeiculo, marca: string, modelo: string, ano: string) =>
  queryOptions({
    queryKey: ["fipe", tipo, "valor", marca, modelo, ano],
    queryFn: () => fipeService.valor(tipo, marca, modelo, ano),
    ...comuns,
  });

/** Busca o valor só quando o ano é escolhido (é um evento, não um carregamento da tela). */
export function useBuscarValorFipe() {
  const clienteConsultas = useQueryClient();
  return useCallback(
    (tipo: TipoVeiculo, marca: string, modelo: string, ano: string) =>
      clienteConsultas.fetchQuery(opcoesDoValor(tipo, marca, modelo, ano)),
    [clienteConsultas],
  );
}
