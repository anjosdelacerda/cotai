/*
 * Chaves do React Query das listas. Depois de criar, corrigir, gerar cotação ou mover,
 * atualizarListas faz o funil, as cotações e o Início buscarem de novo, sem F5.
 */
import type { QueryClient } from "@tanstack/react-query";

export const CHAVE_DO_FUNIL = ["negociacoes"] as const;
export const CHAVE_DAS_COTACOES = ["cotacoes"] as const;
export const CHAVE_DO_INICIO = ["inicio"] as const;

export const chaveDaNegociacao = (id: string) => ["negociacao", id] as const;

export async function atualizarListas(clienteConsultas: QueryClient): Promise<void> {
  await Promise.all([
    clienteConsultas.invalidateQueries({ queryKey: CHAVE_DO_FUNIL }),
    clienteConsultas.invalidateQueries({ queryKey: CHAVE_DAS_COTACOES }),
    clienteConsultas.invalidateQueries({ queryKey: CHAVE_DO_INICIO }),
  ]);
}
