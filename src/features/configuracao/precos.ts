import { escolherTabelaVigente } from "@/domain/cotacao/cotar";
import type { Tabela } from "@/domain/cotacao/tipos";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import type { Composicao, MudancaDeMensalidades, ParticipacaoNaFaixa, SituacaoDaTabela, VigenciaDeTabela } from "./types";

const BPS_POR_PONTO = 100;
const BPS_MAXIMO = 10_000;

export function bpsDoTexto(texto: string): number | null {
  const limpo = texto.trim().replace("%", "").trim();
  const partes = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(limpo);
  if (!partes) return null;
  const inteiro = Number(partes[1]);
  const decimais = Number((partes[2] ?? "").padEnd(2, "0"));
  const bps = inteiro * BPS_POR_PONTO + decimais;
  return bps <= BPS_MAXIMO ? bps : null;
}

export function textoDoBps(bps: number): string {
  const inteiro = Math.trunc(bps / BPS_POR_PONTO);
  const resto = bps - inteiro * BPS_POR_PONTO;
  if (resto === 0) return String(inteiro);
  const decimais = String(resto).padStart(2, "0").replace(/0$/, "");
  return `${inteiro},${decimais}`;
}

function comoTabela(vigencia: VigenciaDeTabela): Tabela {
  return {
    id: vigencia.id,
    regional: vigencia.regional_id,
    nome: "",
    vigente_de: vigencia.vigente_de,
    vigente_ate: vigencia.vigente_ate,
    adesao_padrao_centavos: 0,
    lista_de_veiculos: "",
    teto_centavos: {},
    faixas: [],
  };
}

export function tabelaVigenteHoje(tabelas: VigenciaDeTabela[], regionalId: string, hoje: string): string | null {
  return escolherTabelaVigente(tabelas.map(comoTabela), regionalId, hoje)?.id ?? null;
}

export function situacaoDaTabela(tabela: VigenciaDeTabela, todas: VigenciaDeTabela[], hoje: string): SituacaoDaTabela {
  if (tabela.vigente_de > hoje) return "futura";
  if (tabela.vigente_ate !== null && tabela.vigente_ate < hoje) return "encerrada";
  return tabelaVigenteHoje(todas, tabela.regional_id, hoje) === tabela.id ? "vigente" : "substituida";
}

export function regionalFicaSemTabela(todas: VigenciaDeTabela[], editada: VigenciaDeTabela, hoje: string): boolean {
  const depois = todas.map((t) => (t.id === editada.id ? editada : t));
  return tabelaVigenteHoje(depois, editada.regional_id, hoje) === null;
}

export function mudancasDeMensalidades(pedidas: Record<string, number | null>): MudancaDeMensalidades {
  const entradas = Object.entries(pedidas).sort(([a], [b]) => a.localeCompare(b));
  return {
    gravar: entradas.flatMap(([plano_id, valor]) => (valor === null ? [] : [{ plano_id, mensalidade_centavos: valor }])),
    remover: entradas.filter(([, valor]) => valor === null).map(([plano_id]) => plano_id),
  };
}

export function faixaSemPlanos(pedidas: Record<string, number | null>): boolean {
  return Object.values(pedidas).every((valor) => valor === null);
}

export function mover<T>(lista: T[], indice: number, passo: -1 | 1): T[] {
  const destino = indice + passo;
  if (indice < 0 || indice >= lista.length || destino < 0 || destino >= lista.length) return lista;
  const nova = [...lista];
  [nova[indice], nova[destino]] = [nova[destino], nova[indice]];
  return nova;
}

export function comOrdem<T>(lista: T[]): (T & { ordem: number })[] {
  return lista.map((item, indice) => ({ ...item, ordem: indice + 1 }));
}

export interface ServicoEmEdicao {
  servico_id: string;
  detalhe: string;
}

export interface AdicionalEmEdicao {
  adicional_id: string;
  preco_centavos: number | null;
}

export interface ComposicaoEmEdicao {
  servicos: ServicoEmEdicao[];
  adicionais: AdicionalEmEdicao[];
}

export function composicaoEmEdicao(composicao: Composicao | undefined): ComposicaoEmEdicao {
  return {
    servicos: (composicao?.servicos ?? []).map((s) => ({ servico_id: s.servico_id, detalhe: s.detalhe ?? "" })),
    adicionais: (composicao?.adicionais ?? []).map((a) => ({ adicional_id: a.adicional_id, preco_centavos: a.preco_centavos })),
  };
}

export function mesmoConteudo<T>(a: T, b: T): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function textoDaMensalidade(centavos: number | undefined): string {
  return centavos === undefined ? "Não oferecido" : formatarReais(centavos);
}

export function textoDaAdesao(adesaoDaFaixa: number | null, adesaoPadrao: number): string {
  return adesaoDaFaixa === null ? `${formatarReais(adesaoPadrao)} (padrão)` : formatarReais(adesaoDaFaixa);
}

export function textoDaParticipacao(participacao: ParticipacaoNaFaixa): string {
  return participacao.tipo === "fixa" ? formatarReais(participacao.centavos) : `${textoDoBps(participacao.bps)}% da FIPE`;
}
