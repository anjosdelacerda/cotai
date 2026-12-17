import type { Papel } from "@/features/auth/types";
import type { TipoVeiculo } from "@/domain/cotacao/tipos";

export type PublicoDaBase = "interno" | "externo";
export type TipoDeServico = "assistencia" | "beneficio";
export type RecursoDeConfiguracao = "regionais" | "bases" | "servicos" | "adicionais" | "usuarios" | "planos" | "tabelas";

export interface ItemComNome {
  id: string;
  nome: string;
}

export interface Regional {
  id: string;
  nome: string;
  ufs: string[];
}

export interface Base {
  id: string;
  nome: string;
  publico: PublicoDaBase;
  regionais: ItemComNome[];
}

export interface Servico {
  id: string;
  nome: string;
  tipo: TipoDeServico;
  descricao: string | null;
}

export interface OfertaNosPlanos {
  planos: number;
  precos_centavos: number[];
}

export interface Adicional {
  id: string;
  nome: string;
  preco_centavos: number;
  conflita_com: ItemComNome[];
  oferta: OfertaNosPlanos;
}

export interface UsuarioDaLista {
  id: string;
  nome: string;
  whatsapp: string;
  papel: Papel;
  base: { id: string; nome: string | null };
  ativo: boolean;
}

export interface DadosRegional {
  nome: string;
  ufs: string[];
}

export interface DadosBase {
  nome: string;
  publico: PublicoDaBase;
  regionais: string[];
}

export interface DadosServico {
  nome: string;
  tipo: TipoDeServico;
  descricao: string | null;
}

export interface DadosAdicional {
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
  aplicar_nos_planos: boolean;
}

export interface DadosUsuario {
  nome: string;
  whatsapp: string;
  base_id: string;
  papel: Papel;
  ativo: boolean;
}

export interface LigacaoDeConflito {
  adicional_id: string;
  conflita_com_id: string;
}

export interface MudancaDeConflitos {
  incluir: LigacaoDeConflito[];
  remover: LigacaoDeConflito[];
}

export interface UfEmOutraRegional {
  uf: string;
  regional_id: string;
}

export const ROTULO_DO_PUBLICO: Record<PublicoDaBase, string> = {
  interno: "Interno",
  externo: "Externo",
};

export const ROTULO_DO_TIPO_DE_SERVICO: Record<TipoDeServico, string> = {
  assistencia: "Assistência",
  beneficio: "Benefício",
};

export interface PlanoDaLista {
  id: string;
  nome: string;
  descricao: string | null;
  tipo_veiculo: TipoVeiculo;
  ordem: number;
  regionais: ItemComNome[];
}

export interface ServicoNaComposicao {
  servico_id: string;
  detalhe: string | null;
}

export interface AdicionalNaComposicao {
  adicional_id: string;
  preco_centavos: number;
}

export interface Composicao {
  servicos: ServicoNaComposicao[];
  adicionais: AdicionalNaComposicao[];
}

export interface PlanoDetalhado extends PlanoDaLista {
  composicoes: Record<string, Composicao>;
}

export interface DadosNovoPlano {
  nome: string;
  descricao: string | null;
  tipo_veiculo: TipoVeiculo;
  ordem: number;
}

export interface DadosDoPlano {
  nome: string;
  descricao: string | null;
  ordem: number;
  regionais: string[];
}

export type SituacaoDaTabela = "vigente" | "encerrada" | "futura" | "substituida";

export interface VigenciaDeTabela {
  id: string;
  regional_id: string;
  vigente_de: string;
  vigente_ate: string | null;
}

export interface TabelaDaLista {
  id: string;
  nome: string;
  regional: ItemComNome;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  situacao: SituacaoDaTabela;
}

export type ParticipacaoNaFaixa = { tipo: "fixa"; centavos: number } | { tipo: "percentual"; bps: number };

export interface FaixaDetalhada {
  id: number;
  categoria_id: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao: ParticipacaoNaFaixa;
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
}

export interface CategoriaDaTabela {
  id: string;
  nome: string;
  tipo_veiculo: TipoVeiculo;
  teto_centavos: number;
}

export interface PlanoDaTabela {
  id: string;
  nome: string;
  tipo_veiculo: TipoVeiculo;
  atende_a_regional: boolean;
}

export interface TabelaDetalhada extends TabelaDaLista {
  lista_de_veiculos: string;
  categorias: CategoriaDaTabela[];
  faixas: FaixaDetalhada[];
  planos: PlanoDaTabela[];
}

export interface DadosDaTabela {
  nome: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  confirmado: boolean;
}

export interface DadosDaFaixa {
  mensalidades: Record<string, number | null>;
  adesao_centavos: number | null;
  participacao: ParticipacaoNaFaixa;
  cobra_rastreador: boolean;
  confirmado: boolean;
}

export interface MudancaDeMensalidades {
  gravar: { plano_id: string; mensalidade_centavos: number }[];
  remover: string[];
}

export const ROTULO_DA_SITUACAO: Record<SituacaoDaTabela, string> = {
  vigente: "Vigente",
  encerrada: "Encerrada",
  futura: "Futura",
  substituida: "Substituída por uma mais nova",
};
