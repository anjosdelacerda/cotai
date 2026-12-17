import type {
  MotivoForaDaTabela,
  ParticipacaoCalculada,
  ResultadoCotacao,
  TipoVeiculo,
} from "@/domain/cotacao/tipos";
import type { StatusCotacao } from "@/features/negociacoes/types";

export type { ResultadoCotacao };

export interface AjustesCotacao {
  plano: string | null;
  adicionais: Record<string, string[]>;
  adesoes: Record<string, number>;
  cupom_pct: number | null;
}

export interface VeiculoParaCalculo {
  base: string;
  uf: string | null;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo: number | null;
  valor_fipe_centavos: number;
}

export type PedidoCalculo = VeiculoParaCalculo & AjustesCotacao;

export type PedidoSimulacao = PedidoCalculo & { data: string };

export type PedidoGerar = AjustesCotacao & { negociacao_id: string };

export interface NomesDoResultado {
  regional: ItemComNome;
  tabela: ItemComNome;
  categoria: ItemComNome | null;
}

export interface RespostaSimulacao {
  resultado: ResultadoCotacao;
  nomes: NomesDoResultado | null;
}

export interface CotacaoCriada {
  id: string;
  numero: number;
}

export const AJUSTES_INICIAIS: AjustesCotacao = { plano: null, adicionais: {}, adesoes: {}, cupom_pct: null };

export type ItemComNome = { id: string; nome: string };

export type AdicionalNoRetrato = {
  id: string;
  nome: string;
  preco_centavos: number;
  marcado: boolean;
};

export type PlanoNoRetrato = {
  id: string;
  nome: string;
  descricao: string;
  escolhido: boolean;
  servicos: string[];
  adicionais: AdicionalNoRetrato[];
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  cupom_pct: number | null;
  desconto_centavos: number;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
};

type RetratoComum = {
  versao: 1;
  data_cotacao: string;
  valida_ate: string | null;
  cliente: { nome: string; celular: string; email: string | null };
  veiculo: {
    tipo: TipoVeiculo;
    tipo_nome: string;
    marca: string;
    modelo: string;
    ano_modelo: number | null;
    placa: string | null;
    valor_fipe_centavos: number;
  };
  estado: { uf: string | null; nome: string | null };
  base: { id: string; nome: string };
  cotado_por: ItemComNome;
  regional: ItemComNome;
  tabela: ItemComNome;
  categoria: ItemComNome | null;
};

export type RetratoOk = RetratoComum & {
  status: "ok";
  faixa: { fipe_de_centavos: number; fipe_ate_centavos: number };
  adesao_original_centavos: number;
  adesao_final_centavos: number;
  participacao: { tipo: ParticipacaoCalculada["tipo"]; bps: number | null; valor_centavos: number };
  cobra_rastreador: boolean;
  cupom_pct: number | null;
  plano_escolhido: ItemComNome | null;
  planos: PlanoNoRetrato[];
};

export type RetratoForaDaTabela = RetratoComum & {
  status: "fora_da_tabela";
  motivo: MotivoForaDaTabela;
  mensagem: string;
  teto_centavos: number | null;
  cobre_desde: number | null;
  planos: [];
};

export type RetratoCotacao = RetratoOk | RetratoForaDaTabela;

export interface CotacaoGravada {
  id: string;
  numero: number;
  negociacao_id: string;
  criada_em: string;
  data_cotacao: string;
  valida_ate: string | null;
  status: StatusCotacao;
  motivo: string | null;
  plano_escolhido: string | null;
  retrato: RetratoCotacao;
  codigo_publico: string;
  celular_do_cliente: string | null;
}

export interface PlanoResumido {
  nome: string;
  mensalidade_final_centavos: number;
}

export interface CotacaoNaLista {
  id: string;
  numero: number;
  criada_em: string;
  negociacao_id: string;
  status: StatusCotacao;
  motivo: string | null;
  valida_ate: string | null;
  cliente: { nome: string };
  veiculo: { marca: string; modelo: string; ano_modelo: number | null };
  plano: PlanoResumido | null;
  cotado_por: string | null;
  codigo_publico: string;
}

export type FiltroDeCotacoes = "todas" | StatusCotacao;
