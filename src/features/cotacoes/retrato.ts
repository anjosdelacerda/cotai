/*
 * Monta o retrato da cotação (R26): tudo em texto, pronto para mostrar e para a proposta,
 * sem depender de a tabela continuar igual. Função pura.
 */
import type {
  Catalogo,
  PlanoCotado,
  ResultadoForaDaTabela,
  ResultadoOk,
} from "@/domain/cotacao/tipos";
import { nomeDoEstado } from "@/features/negociacoes/estados";
import { ROTULO_DO_TIPO, type DadosCliente, type DadosVeiculo } from "@/features/negociacoes/types";
import type { ItemComNome, NomesDoResultado, PlanoNoRetrato, RetratoCotacao } from "./types";

export interface DadosDoRetrato {
  resultado: ResultadoOk | ResultadoForaDaTabela;
  catalogo: Catalogo;
  /** Data da cotação (AAAA-MM-DD). */
  data: string;
  cliente: DadosCliente;
  veiculo: DadosVeiculo;
  base: ItemComNome;
  cotadoPor: ItemComNome;
}

function nomeOuId(lista: { id: string; nome: string }[], id: string): ItemComNome {
  return { id, nome: lista.find((item) => item.id === id)?.nome ?? id };
}

/** Regional, tabela e categoria do resultado com os nomes do catálogo (o cálculo devolve só os códigos). */
export function nomesDoResultado(
  resultado: ResultadoOk | ResultadoForaDaTabela,
  catalogo: Catalogo,
): NomesDoResultado {
  return {
    regional: nomeOuId(catalogo.regionais, resultado.regional),
    tabela: nomeOuId(catalogo.tabelas, resultado.tabela),
    categoria: resultado.categoria ? nomeOuId(catalogo.categorias, resultado.categoria) : null,
  };
}

/** Um plano calculado no formato do retrato (o mesmo que os cartões mostram). */
export function planoParaExibir(p: PlanoCotado): PlanoNoRetrato {
  return {
    id: p.plano,
    nome: p.nome,
    descricao: p.descricao,
    escolhido: p.selecionado,
    servicos: [...p.servicos],
    adicionais: p.adicionais_oferecidos.map((a) => ({
      id: a.adicional,
      nome: a.nome,
      preco_centavos: a.preco_centavos,
      marcado: a.marcado,
    })),
    mensalidade_original_centavos: p.mensalidade_original_centavos,
    adicionais_centavos: p.adicionais_centavos,
    cupom_pct: p.cupom_pct,
    desconto_centavos: p.desconto_centavos,
    mensalidade_final_centavos: p.mensalidade_final_centavos,
    adesao_original_centavos: p.adesao_original_centavos,
    adesao_final_centavos: p.adesao_final_centavos,
  };
}

export function montarRetrato({
  resultado,
  catalogo,
  data,
  cliente,
  veiculo,
  base,
  cotadoPor,
}: DadosDoRetrato): RetratoCotacao {
  const comum = {
    versao: 1 as const,
    data_cotacao: data,
    cliente: { nome: cliente.nome, celular: cliente.celular, email: cliente.email },
    veiculo: {
      tipo: veiculo.tipo,
      tipo_nome: ROTULO_DO_TIPO[veiculo.tipo],
      marca: veiculo.marca,
      modelo: veiculo.modelo,
      ano_modelo: veiculo.ano_modelo,
      placa: veiculo.placa,
      valor_fipe_centavos: veiculo.valor_fipe_centavos,
    },
    estado: { uf: veiculo.uf ? veiculo.uf.toUpperCase() : null, nome: nomeDoEstado(veiculo.uf) },
    base,
    cotado_por: cotadoPor,
    ...nomesDoResultado(resultado, catalogo),
  };

  if (resultado.status === "fora_da_tabela") {
    return {
      ...comum,
      status: "fora_da_tabela",
      valida_ate: null,
      motivo: resultado.motivo,
      mensagem: resultado.mensagem,
      teto_centavos: resultado.teto_centavos,
      cobre_desde: resultado.cobre_desde,
      planos: [],
    };
  }

  const escolhido = resultado.planos.find((p) => p.selecionado) ?? null;

  return {
    ...comum,
    status: "ok",
    valida_ate: resultado.valida_ate,
    faixa: { fipe_de_centavos: resultado.faixa[0], fipe_ate_centavos: resultado.faixa[1] },
    adesao_original_centavos: resultado.adesao_original_centavos,
    adesao_final_centavos: resultado.adesao_final_centavos,
    participacao: { ...resultado.participacao },
    cobra_rastreador: resultado.cobra_rastreador,
    cupom_pct: resultado.cupom_pct,
    plano_escolhido: escolhido ? { id: escolhido.plano, nome: escolhido.nome } : null,
    planos: resultado.planos.map(planoParaExibir),
  };
}

/** Número para exibir: 6 dígitos, com zeros à esquerda. */
export function formatarNumeroCotacao(numero: number): string {
  return String(numero).padStart(6, "0");
}
