export interface AdicionalNaProposta {
  nome: string;
  preco_centavos: number;
}

export interface CupomNaProposta {
  pct: number;
  desconto_centavos: number;
}

export interface PlanoNaProposta {
  nome: string;
  descricao: string;
  escolhido: boolean;
  servicos: string[];
  adicionais: AdicionalNaProposta[];
  mensalidade_final_centavos: number;
  cupom: CupomNaProposta | null;
  adesao_centavos: number;
}

export interface ParticipacaoNaProposta {
  valor_centavos: number;
  bps: number | null;
}

export interface PropostaComPlanos {
  status: "ok";
  planos: PlanoNaProposta[];
  participacao: ParticipacaoNaProposta;
  cobra_rastreador: boolean;
}

export interface PropostaForaDaTabela {
  status: "fora_da_tabela";
}

export type ConteudoDaProposta = PropostaComPlanos | PropostaForaDaTabela;

export interface PropostaPublica {
  numero: number;
  valida_ate: string | null;
  vencida: boolean;
  cliente: { nome: string };
  veiculo: {
    marca: string;
    modelo: string;
    ano_modelo: number | null;
    valor_fipe_centavos: number;
    estado: string | null;
  };
  vendedor: { nome: string; whatsapp: string };
  conteudo: ConteudoDaProposta;
}

export interface EnvioRegistrado {
  proposta_enviada_em: string;
}
