"use client";

import { useMutation, useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import type { ErroApi } from "@/services/http";
import { configuracaoService } from "@/services/configuracao.service";
import type { RecursoDeConfiguracao } from "../types";

export const CHAVE_DA_CONFIGURACAO = ["configuracao"] as const;

const chaveDoRecurso = (recurso: RecursoDeConfiguracao) => [...CHAVE_DA_CONFIGURACAO, recurso] as const;

export interface PedidoDeGravacao<D> {
  id: string | null;
  dados: D;
}

async function atualizarOQueDepende(clienteConsultas: QueryClient): Promise<void> {
  await Promise.all([
    clienteConsultas.invalidateQueries({ queryKey: CHAVE_DA_CONFIGURACAO }),
    clienteConsultas.invalidateQueries({ queryKey: ["opcoes"] }),
    clienteConsultas.invalidateQueries({ queryKey: ["calculo"] }),
    clienteConsultas.invalidateQueries({ queryKey: ["simulacao"] }),
  ]);
}

export function useListaDaConfiguracao<T>(recurso: RecursoDeConfiguracao) {
  return useQuery<T[], ErroApi>({
    queryKey: chaveDoRecurso(recurso),
    queryFn: () => configuracaoService.listar<T>(recurso),
  });
}

export function useGravar<D>(recurso: RecursoDeConfiguracao) {
  const clienteConsultas = useQueryClient();
  return useMutation<string, ErroApi, PedidoDeGravacao<D>>({
    mutationFn: ({ id, dados }) =>
      id === null ? configuracaoService.criar(recurso, dados) : configuracaoService.alterar(recurso, id, dados),
    onSettled: () => atualizarOQueDepende(clienteConsultas),
  });
}

export function useExcluir(recurso: RecursoDeConfiguracao) {
  const clienteConsultas = useQueryClient();
  return useMutation<void, ErroApi, string>({
    mutationFn: (id) => configuracaoService.excluir(recurso, id),
    onSettled: () => atualizarOQueDepende(clienteConsultas),
  });
}
