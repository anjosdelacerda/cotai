import type { NegociacaoNoFunil } from "@/features/funil/types";

export interface ResumoInicio {
  /** Novo lead, cotação e em negociação, agora. */
  abertas: number;
  propostas_hoje: number;
  vendas_hoje: number;
  vendas_mes: number;
  /** Para o primeiro acesso: sem nada cadastrado, a tela dá boas-vindas em vez de zeros. */
  total_negociacoes: number;
  /** As abertas com movimento mais recente. */
  recentes: NegociacaoNoFunil[];
}

/** Quantas aparecem em "Continue de onde parou". */
export const QUANTAS_RECENTES = 5;
