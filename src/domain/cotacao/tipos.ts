export type TipoVeiculo = "carro" | "moto" | "caminhao";

export interface Regional {
  id: string;
  nome: string;
  ufs: string[];
}

export interface Base {
  id: string;
  nome: string;
  publico: string;
  regionais: string[];
}

export interface Categoria {
  id: string;
  nome: string;
  tipo_veiculo: TipoVeiculo;
  desempate: number;
}

export interface Servico {
  id: string;
  nome: string;
  tipo: string;
}

export interface Adicional {
  id: string;
  nome: string;
  preco_centavos: number;
  conflita_com: string[];
}

export interface ServicoNaComposicao {
  servico: string;
  detalhe?: string | null;
}

export interface AdicionalNaComposicao {
  adicional: string;
  preco_centavos: number;
}

export interface ComposicaoPlano {
  servicos: ServicoNaComposicao[];
  adicionais: AdicionalNaComposicao[];
}

export interface Plano {
  id: string;
  nome: string;
  descricao: string;
  tipo_veiculo: TipoVeiculo;
  ordem: number;
  regionais: string[];
  composicao: Record<string, ComposicaoPlano>;
}

export interface ParticipacaoFixa {
  tipo: "fixa";
  centavos: number;
}

export interface ParticipacaoPercentual {
  tipo: "percentual";
  bps: number;
}

export type ParticipacaoDaFaixa = ParticipacaoFixa | ParticipacaoPercentual;

export interface Faixa {
  categoria: string;
  fipe_de_centavos: number;
  fipe_ate_centavos: number;
  adesao_centavos: number | null;
  participacao: ParticipacaoDaFaixa;
  cobra_rastreador: boolean;
  mensalidades: Record<string, number>;
}

export interface Tabela {
  id: string;
  regional: string;
  nome: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
  lista_de_veiculos: string;
  teto_centavos: Record<string, number>;
  faixas: Faixa[];
}

export interface MarcaNaLista {
  marca: string;
  ano_minimo: number | null;
  familias: string[];
  versoes: string[];
}

export type ListaDeVeiculos = Record<string, MarcaNaLista[]>;

export interface Catalogo {
  regionais: Regional[];
  bases: Base[];
  categorias: Categoria[];
  servicos: Servico[];
  adicionais: Adicional[];
  planos: Plano[];
  tabelas: Tabela[];
  listas_de_veiculos: Record<string, ListaDeVeiculos>;
}

export interface EntradaCotacao {
  data: string;
  base: string;
  uf?: string | null;
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano_modelo?: number | null;
  valor_fipe_centavos: number;
  plano?: string | null;
  adicionais?: Record<string, string[]> | null;
  adesoes?: Record<string, number> | null;
  cupom_pct?: number | null;
}

export type CodigoErro =
  | "entrada_invalida"
  | "base_inexistente"
  | "uf_obrigatoria"
  | "uf_sem_regional"
  | "regional_fora_da_base"
  | "sem_tabela_vigente"
  | "sem_plano_na_faixa"
  | "plano_indisponivel"
  | "adicionais_conflitantes";

export type MotivoForaDaTabela = "nao_coberto" | "ano_nao_coberto" | "sem_faixa" | "acima_do_teto";

export type CampoEntrada =
  | "data"
  | "tipo"
  | "ano_modelo"
  | "valor_fipe_centavos"
  | "cupom_pct"
  | "adesoes";

export interface ResultadoErro {
  status: "erro";
  codigo: CodigoErro;
  mensagem: string;
}

export interface ResultadoForaDaTabela {
  status: "fora_da_tabela";
  regional: string;
  tabela: string;
  categoria: string | null;
  motivo: MotivoForaDaTabela;
  teto_centavos: number | null;
  cobre_desde: number | null;
  mensagem: string;
}

export interface ParticipacaoCalculada {
  tipo: ParticipacaoDaFaixa["tipo"];
  bps: number | null;
  valor_centavos: number;
}

export interface AdicionalOferecido {
  adicional: string;
  nome: string;
  preco_centavos: number;
  marcado: boolean;
}

export interface PlanoCotado {
  plano: string;
  nome: string;
  descricao: string;
  selecionado: boolean;
  servicos: string[];
  qtd_servicos: number;
  adicionais_oferecidos: AdicionalOferecido[];
  adicionais_marcados: string[];
  mensalidade_original_centavos: number;
  adicionais_centavos: number;
  cupom_pct: number | null;
  desconto_centavos: number;
  mensalidade_final_centavos: number;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
}

export interface ResultadoOk {
  status: "ok";
  data: string;
  regional: string;
  regional_nome: string;
  tabela: string;
  tabela_nome: string;
  categoria: string;
  categoria_nome: string;
  faixa: [number, number];
  participacao: ParticipacaoCalculada;
  cobra_rastreador: boolean;
  cupom_pct: number | null;
  plano_escolhido: string | null;
  adesao_original_centavos: number;
  adesao_final_centavos: number;
  planos: PlanoCotado[];
  valida_ate: string;
}

export type ResultadoCotacao = ResultadoErro | ResultadoForaDaTabela | ResultadoOk;
