/*
 * Monta a PropostaPublica a partir do retrato gravado, campo a campo. Função pura.
 * Nada é recalculado: planos e valores são os do retrato.
 */
import type { PlanoNoRetrato, RetratoCotacao } from "@/features/cotacoes/types";
import { situacaoDaValidade } from "@/features/cotacoes/validade";
import type { PlanoNaProposta, PropostaPublica } from "./types";

export interface DadosDaProposta {
  numero: number;
  retrato: RetratoCotacao;
  vendedor: { nome: string; whatsapp: string };
  /** Hoje em São Paulo (AAAA-MM-DD). */
  hoje: string;
}

function planoNaProposta(plano: PlanoNoRetrato): PlanoNaProposta {
  return {
    nome: plano.nome,
    descricao: plano.descricao,
    escolhido: plano.escolhido,
    servicos: [...plano.servicos],
    adicionais: plano.adicionais
      .filter((adicional) => adicional.marcado)
      .map((adicional) => ({ nome: adicional.nome, preco_centavos: adicional.preco_centavos })),
    mensalidade_final_centavos: plano.mensalidade_final_centavos,
    cupom: plano.cupom_pct === null ? null : { pct: plano.cupom_pct, desconto_centavos: plano.desconto_centavos },
    adesao_centavos: plano.adesao_final_centavos,
  };
}

/** O escolhido primeiro; os outros mantêm a ordem do retrato. */
export function ordenarPlanos<T extends { escolhido: boolean }>(planos: T[]): T[] {
  return [...planos.filter((p) => p.escolhido), ...planos.filter((p) => !p.escolhido)];
}

export function montarPropostaPublica({ numero, retrato, vendedor, hoje }: DadosDaProposta): PropostaPublica {
  return {
    numero,
    valida_ate: retrato.valida_ate,
    vencida: situacaoDaValidade(retrato.valida_ate, hoje) === "vencida",
    cliente: { nome: retrato.cliente.nome },
    veiculo: {
      marca: retrato.veiculo.marca,
      modelo: retrato.veiculo.modelo,
      ano_modelo: retrato.veiculo.ano_modelo,
      valor_fipe_centavos: retrato.veiculo.valor_fipe_centavos,
      estado: retrato.estado.uf ? retrato.estado.nome : null,
    },
    vendedor: { nome: vendedor.nome, whatsapp: vendedor.whatsapp },
    conteudo:
      retrato.status === "fora_da_tabela"
        ? { status: "fora_da_tabela" }
        : {
            status: "ok",
            planos: ordenarPlanos(retrato.planos.map(planoNaProposta)),
            participacao: {
              valor_centavos: retrato.participacao.valor_centavos,
              bps: retrato.participacao.tipo === "percentual" ? retrato.participacao.bps : null,
            },
            cobra_rastreador: retrato.cobra_rastreador,
          },
  };
}
