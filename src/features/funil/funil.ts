/*
 * Regras de tela do funil: busca, colunas, tempo na etapa e o que o cartão mostra. Funções puras.
 */
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { situacaoDaValidade } from "@/features/cotacoes/validade";
import { combina, chaveDeBusca } from "@/features/negociacoes/busca";
import type { EtapaFunil } from "@/features/negociacoes/types";
import { ETAPAS, type NegociacaoNoFunil } from "./types";

function textoDaNegociacao(n: NegociacaoNoFunil): string {
  const { marca, modelo, ano_modelo, placa } = n.veiculo;
  return [n.cliente.nome, marca, modelo, ano_modelo ?? "", placa ?? ""].join(" ");
}

/** Busca por cliente, veículo ou placa (sem acento, traço e maiúscula) e, para o admin, por vendedor. */
export function filtrarNegociacoes(
  lista: readonly NegociacaoNoFunil[],
  busca: string,
  vendedorId: string | null,
): NegociacaoNoFunil[] {
  const doVendedor = vendedorId === null ? [...lista] : lista.filter((n) => n.vendedor.id === vendedorId);
  if (chaveDeBusca(busca) === "") return doVendedor;
  return doVendedor.filter((n) => combina(textoDaNegociacao(n), busca));
}

/** Mais recente na etapa primeiro. */
function maisRecentePrimeiro(a: NegociacaoNoFunil, b: NegociacaoNoFunil): number {
  return b.etapa_mudou_em.localeCompare(a.etapa_mudou_em) || a.id.localeCompare(b.id);
}

/** As colunas do funil, todas presentes (mesmo vazias), cada uma com a mais recente em cima. */
export function agruparPorEtapa(lista: readonly NegociacaoNoFunil[]): Record<EtapaFunil, NegociacaoNoFunil[]> {
  const colunas = Object.fromEntries(ETAPAS.map((etapa) => [etapa, [] as NegociacaoNoFunil[]])) as Record<
    EtapaFunil,
    NegociacaoNoFunil[]
  >;
  for (const n of lista) colunas[n.etapa].push(n);
  for (const etapa of ETAPAS) colunas[etapa].sort(maisRecentePrimeiro);
  return colunas;
}

/** Vendedores que aparecem na lista, para o filtro do admin. */
export function vendedoresDaLista(lista: readonly NegociacaoNoFunil[]): { id: string; nome: string }[] {
  const porId = new Map<string, string>();
  for (const n of lista) porId.set(n.vendedor.id, n.vendedor.nome ?? "Sem nome");
  return [...porId].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

/** A lista com a negociação já na nova etapa (para a tela mudar na hora, antes da resposta). */
export function moverNaLista(
  lista: readonly NegociacaoNoFunil[],
  id: string,
  etapa: EtapaFunil,
  quando: string,
): NegociacaoNoFunil[] {
  return lista.map((n) => (n.id === id && n.etapa !== etapa ? { ...n, etapa, etapa_mudou_em: quando } : n));
}

// "always": "há 1 dia" em vez de "ontem", que fica estranho em "Nesta etapa ontem".
const relativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "always" });

const UNIDADES: { unidade: Intl.RelativeTimeFormatUnit; ms: number }[] = [
  { unidade: "year", ms: 365 * 24 * 60 * 60 * 1000 },
  { unidade: "month", ms: 30 * 24 * 60 * 60 * 1000 },
  { unidade: "day", ms: 24 * 60 * 60 * 1000 },
  { unidade: "hour", ms: 60 * 60 * 1000 },
  { unidade: "minute", ms: 60 * 1000 },
];

export const AGORA = "agora";

/** "há 3 dias", "há 1 dia", "há 2 horas", "agora". */
export function tempoDesde(iso: string, agora: number): string {
  const passado = Math.max(0, agora - new Date(iso).getTime());
  for (const { unidade, ms } of UNIDADES) {
    if (passado >= ms) return relativo.format(-Math.floor(passado / ms), unidade);
  }
  return AGORA;
}

/** "Nesta etapa há 3 dias", ou "Chegou agora nesta etapa". */
export function textoDoTempoNaEtapa(iso: string, agora: number): string {
  const tempo = tempoDesde(iso, agora);
  return tempo === AGORA ? "Chegou agora nesta etapa" : `Nesta etapa ${tempo}`;
}

/** O que o cartão diz sobre preço, pela última cotação. */
export function textoDaMensalidade(n: NegociacaoNoFunil): string {
  const ultima = n.ultima_cotacao;
  if (ultima === null) return "Sem cotação ainda";
  if (ultima.status === "fora_da_tabela") return "Fora da tabela";
  if (ultima.plano === null) return "Sem plano escolhido";
  return `${formatarReais(ultima.plano.mensalidade_final_centavos)}/mês`;
}

/** A última cotação venceu (comparada com hoje em São Paulo; no próprio dia ainda vale). */
export function cotacaoVencida(n: NegociacaoNoFunil, hoje: string): boolean {
  const ultima = n.ultima_cotacao;
  return ultima !== null && ultima.status === "ok" && situacaoDaValidade(ultima.valida_ate, hoje) === "vencida";
}

/** Indo para Venda sem nenhuma cotação com planos: pede confirmação. */
export function pedeConfirmacao(destino: EtapaFunil, temCotacaoComPlanos: boolean): boolean {
  return destino === "venda" && !temCotacaoComPlanos;
}

export const PERGUNTA_VENDA_SEM_PLANOS =
  "Esta negociação não tem cotação com planos. Marcar como venda mesmo assim?";

/** O botão principal do cartão: avança uma etapa. Em Venda e Perdida não há. */
export interface ProximoPasso {
  destino: EtapaFunil;
  rotulo: string;
}

const PROXIMO_PASSO: Partial<Record<EtapaFunil, ProximoPasso>> = {
  novo_lead: { destino: "cotacao", rotulo: "Avançar para Cotação" },
  cotacao: { destino: "em_negociacao", rotulo: "Avançar para Em negociação" },
  em_negociacao: { destino: "venda", rotulo: "Marcar como venda" },
};

export function proximoPasso(etapa: EtapaFunil): ProximoPasso | null {
  return PROXIMO_PASSO[etapa] ?? null;
}

/** Sem etapa na URL: a primeira que tiver negociação (ou a primeira de todas). */
export function etapaPadrao(colunas: Record<EtapaFunil, readonly NegociacaoNoFunil[]>): EtapaFunil {
  return ETAPAS.find((etapa) => colunas[etapa].length > 0) ?? ETAPAS[0];
}

/** Com busca: a etapa aberta não achou nada, mas esta outra achou (a primeira na ordem do funil). */
export function outraEtapaComResultado(
  colunas: Record<EtapaFunil, readonly NegociacaoNoFunil[]>,
  aberta: EtapaFunil,
): EtapaFunil | null {
  if (colunas[aberta].length > 0) return null;
  return ETAPAS.find((etapa) => colunas[etapa].length > 0) ?? null;
}

export function ehEtapa(valor: unknown): valor is EtapaFunil {
  return typeof valor === "string" && (ETAPAS as readonly string[]).includes(valor);
}
