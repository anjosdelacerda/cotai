/*
 * A proposta que o cliente abre sem login. Só o que o documento mostra, montado campo a campo
 * a partir do retrato gravado. NÃO leva: celular, e-mail e placa do cliente, ids internos, base,
 * tabela, categoria, regional, motivo interno nem adicionais não marcados.
 */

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
  /** Em texto, na ordem do retrato. */
  servicos: string[];
  /** Só os marcados. */
  adicionais: AdicionalNaProposta[];
  mensalidade_final_centavos: number;
  /** null sem cupom. */
  cupom: CupomNaProposta | null;
  /** A adesão final deste plano (combinada ou de tabela). */
  adesao_centavos: number;
}

export interface ParticipacaoNaProposta {
  valor_centavos: number;
  /** Só quando é percentual da FIPE. */
  bps: number | null;
}

export interface PropostaComPlanos {
  status: "ok";
  /** O escolhido primeiro; os outros na ordem do retrato. */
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
  /** AAAA-MM-DD. null fora da tabela. */
  valida_ate: string | null;
  /** Pelo dia de hoje em São Paulo. */
  vencida: boolean;
  cliente: { nome: string };
  veiculo: {
    marca: string;
    modelo: string;
    ano_modelo: number | null;
    valor_fipe_centavos: number;
    /** Nome do estado onde circula. null sem estado. */
    estado: string | null;
  };
  /** O vendedor da negociação, com o nome e o WhatsApp de hoje (não os de quem cotou). */
  vendedor: { nome: string; whatsapp: string };
  conteudo: ConteudoDaProposta;
}

/** Resposta do registro de envio. */
export interface EnvioRegistrado {
  proposta_enviada_em: string;
}
