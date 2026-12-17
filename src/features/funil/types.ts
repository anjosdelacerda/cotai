import { Constants } from "@/types/database.types";
import type { PlanoResumido } from "@/features/cotacoes/types";
import type { EtapaFunil, StatusCotacao } from "@/features/negociacoes/types";

/** As etapas na ordem do funil, como estão no banco (enum etapa_funil). */
export const ETAPAS: readonly EtapaFunil[] = Constants.public.Enums.etapa_funil;

/** Etapas em que a negociação ainda está em andamento. */
export const ETAPAS_ABERTAS: readonly EtapaFunil[] = ["novo_lead", "cotacao", "em_negociacao"];

/** Etapas fechadas: mostram só as mais recentes, com "Ver mais". */
export const ETAPAS_FECHADAS: readonly EtapaFunil[] = ETAPAS.filter((etapa) => !ETAPAS_ABERTAS.includes(etapa));

/** Quantas aparecem de cada vez nas etapas fechadas. */
export const POR_VEZ_NAS_FECHADAS = 10;

export interface UltimaCotacao {
  id: string;
  numero: number;
  criada_em: string;
  status: StatusCotacao;
  valida_ate: string | null;
  plano: PlanoResumido | null;
}

export interface NegociacaoNoFunil {
  id: string;
  etapa: EtapaFunil;
  etapa_mudou_em: string;
  proposta_enviada_em: string | null;
  cliente: { nome: string };
  veiculo: { marca: string; modelo: string; ano_modelo: number | null; placa: string | null };
  /** nome null quando o banco não deixa ler o perfil. */
  vendedor: { id: string; nome: string | null };
  ultima_cotacao: UltimaCotacao | null;
  /** Para a confirmação de "Venda": alguma cotação desta negociação tem planos. */
  tem_cotacao_com_planos: boolean;
}

export interface EtapaMudada {
  id: string;
  etapa: EtapaFunil;
  etapa_mudou_em: string;
}
