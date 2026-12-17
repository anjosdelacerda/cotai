import type { Papel } from "@/features/auth/types";

export type PublicoDaBase = "interno" | "externo";
export type TipoDeServico = "assistencia" | "beneficio";
export type RecursoDeConfiguracao = "regionais" | "bases" | "servicos" | "adicionais" | "usuarios";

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
