import type { TipoVeiculo } from "@/domain/cotacao/tipos";
import type { Database } from "@/types/database.types";

export type EtapaFunil = Database["public"]["Enums"]["etapa_funil"];
export type StatusCotacao = Database["public"]["Enums"]["status_cotacao"];

export const ROTULO_DA_ETAPA: Record<EtapaFunil, string> = {
  novo_lead: "Novo lead",
  cotacao: "Cotação",
  em_negociacao: "Em negociação",
  venda: "Venda",
  perdida: "Perdida",
};

export const ROTULO_DO_TIPO: Record<TipoVeiculo, string> = {
  carro: "Carro",
  moto: "Moto",
  caminhao: "Caminhão",
};

export interface DadosCliente {
  nome: string;
  /** Só dígitos, com DDD, sem o 55. */
  celular: string;
  email: string | null;
}

export interface DadosVeiculo {
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  valor_fipe_centavos: number;
  uf: string | null;
  /** Maiúsculas, sem traço. */
  placa: string | null;
}

export interface DadosNegociacao {
  base: string;
  cliente: DadosCliente;
  veiculo: DadosVeiculo;
}

export interface NegociacaoCriada {
  id: string;
}

export interface RegionalDaBase {
  id: string;
  nome: string;
  ufs: string[];
}

export interface BaseComRegionais {
  id: string;
  nome: string;
  regionais: RegionalDaBase[];
}

export interface Opcoes {
  bases: BaseComRegionais[];
  base_do_usuario: string;
}

export interface CotacaoDaNegociacao {
  id: string;
  numero: number;
  criada_em: string;
  data_cotacao: string;
  valida_ate: string | null;
  status: StatusCotacao;
  motivo: string | null;
  plano_escolhido: string | null;
}

export interface Negociacao {
  id: string;
  etapa: EtapaFunil;
  criada_em: string;
  base: { id: string; nome: string | null };
  cliente: DadosCliente & { id: string };
  veiculo: DadosVeiculo;
  /** Mais nova primeiro. */
  cotacoes: CotacaoDaNegociacao[];
}
