/*
 * Busca, filtro e páginas da lista de cotações. Funções puras.
 */
import { chaveDeBusca, combina } from "@/features/negociacoes/busca";
import type { CotacaoNaLista, FiltroDeCotacoes } from "./types";

export const POR_PAGINA = 20;

/** "3" e "000003" acham a cotação 3. */
function numeroBuscado(busca: string): number | null {
  const limpo = busca.trim();
  return /^\d+$/.test(limpo) ? Number(limpo) : null;
}

function textoDaCotacao(c: CotacaoNaLista): string {
  return [c.cliente.nome, c.veiculo.marca, c.veiculo.modelo, c.veiculo.ano_modelo ?? ""].join(" ");
}

/**
 * Filtra por situação e busca por número, cliente ou veículo (sem ligar para acento, traço e maiúscula).
 * Busca só com números: a cotação com esse número vem primeiro, depois as que têm esses números no texto.
 * A ordem da lista (mais recentes primeiro) é mantida.
 */
export function filtrarCotacoes(
  lista: readonly CotacaoNaLista[],
  busca: string,
  filtro: FiltroDeCotacoes,
): CotacaoNaLista[] {
  const doFiltro = filtro === "todas" ? [...lista] : lista.filter((c) => c.status === filtro);
  if (chaveDeBusca(busca) === "") return doFiltro;

  const numero = numeroBuscado(busca);
  const peloNumero = numero === null ? [] : doFiltro.filter((c) => c.numero === numero);
  const peloTexto = doFiltro.filter((c) => !peloNumero.includes(c) && combina(textoDaCotacao(c), busca));
  return [...peloNumero, ...peloTexto];
}

export function totalDePaginas(quantidade: number): number {
  return Math.max(1, Math.ceil(quantidade / POR_PAGINA));
}

/** A página pedida (começa em 1), corrigida se passou do fim. */
export function paginaDaLista<T>(lista: readonly T[], pagina: number): { itens: T[]; pagina: number } {
  const certa = Math.min(Math.max(1, pagina), totalDePaginas(lista.length));
  return { itens: lista.slice((certa - 1) * POR_PAGINA, certa * POR_PAGINA), pagina: certa };
}
