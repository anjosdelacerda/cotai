import type { NegociacaoNoFunil } from "@/features/funil/types";

export interface ResumoInicio {
  abertas: number;
  propostas_hoje: number;
  vendas_hoje: number;
  vendas_mes: number;
  total_negociacoes: number;
  recentes: NegociacaoNoFunil[];
}

export const QUANTAS_RECENTES = 5;
