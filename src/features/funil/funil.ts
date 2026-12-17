import { formatarReais } from "@/domain/cotacao/dinheiro";
import { situacaoDaValidade } from "@/features/cotacoes/validade";
import { combina, chaveDeBusca } from "@/features/negociacoes/busca";
import type { EtapaFunil } from "@/features/negociacoes/types";
import { ETAPAS, type NegociacaoNoFunil } from "./types";

function textoDaNegociacao(n: NegociacaoNoFunil): string {
  const { marca, modelo, ano_modelo, placa } = n.veiculo;
  return [n.cliente.nome, marca, modelo, ano_modelo ?? "", placa ?? ""].join(" ");
}

export function filtrarNegociacoes(
  lista: readonly NegociacaoNoFunil[],
  busca: string,
  vendedorId: string | null,
): NegociacaoNoFunil[] {
  const doVendedor = vendedorId === null ? [...lista] : lista.filter((n) => n.vendedor.id === vendedorId);
  if (chaveDeBusca(busca) === "") return doVendedor;
  return doVendedor.filter((n) => combina(textoDaNegociacao(n), busca));
}

function maisRecentePrimeiro(a: NegociacaoNoFunil, b: NegociacaoNoFunil): number {
  return b.etapa_mudou_em.localeCompare(a.etapa_mudou_em) || a.id.localeCompare(b.id);
}

export function agruparPorEtapa(lista: readonly NegociacaoNoFunil[]): Record<EtapaFunil, NegociacaoNoFunil[]> {
  const colunas = Object.fromEntries(ETAPAS.map((etapa) => [etapa, [] as NegociacaoNoFunil[]])) as Record<
    EtapaFunil,
    NegociacaoNoFunil[]
  >;
  for (const n of lista) colunas[n.etapa].push(n);
  for (const etapa of ETAPAS) colunas[etapa].sort(maisRecentePrimeiro);
  return colunas;
}

export function vendedoresDaLista(lista: readonly NegociacaoNoFunil[]): { id: string; nome: string }[] {
  const porId = new Map<string, string>();
  for (const n of lista) porId.set(n.vendedor.id, n.vendedor.nome ?? "Sem nome");
  return [...porId].map(([id, nome]) => ({ id, nome })).sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
}

export function moverNaLista(
  lista: readonly NegociacaoNoFunil[],
  id: string,
  etapa: EtapaFunil,
  quando: string,
): NegociacaoNoFunil[] {
  return lista.map((n) => (n.id === id && n.etapa !== etapa ? { ...n, etapa, etapa_mudou_em: quando } : n));
}

const relativo = new Intl.RelativeTimeFormat("pt-BR", { numeric: "always" });

const UNIDADES: { unidade: Intl.RelativeTimeFormatUnit; ms: number }[] = [
  { unidade: "year", ms: 365 * 24 * 60 * 60 * 1000 },
  { unidade: "month", ms: 30 * 24 * 60 * 60 * 1000 },
  { unidade: "day", ms: 24 * 60 * 60 * 1000 },
  { unidade: "hour", ms: 60 * 60 * 1000 },
  { unidade: "minute", ms: 60 * 1000 },
];

export const AGORA = "agora";

export function tempoDesde(iso: string, agora: number): string {
  const passado = Math.max(0, agora - new Date(iso).getTime());
  for (const { unidade, ms } of UNIDADES) {
    if (passado >= ms) return relativo.format(-Math.floor(passado / ms), unidade);
  }
  return AGORA;
}

export function textoDoTempoNaEtapa(iso: string, agora: number): string {
  const tempo = tempoDesde(iso, agora);
  return tempo === AGORA ? "Chegou agora nesta etapa" : `Nesta etapa ${tempo}`;
}

export function textoDaMensalidade(n: NegociacaoNoFunil): string {
  const ultima = n.ultima_cotacao;
  if (ultima === null) return "Sem cotação ainda";
  if (ultima.status === "fora_da_tabela") return "Fora da tabela";
  if (ultima.plano === null) return "Sem plano escolhido";
  return `${formatarReais(ultima.plano.mensalidade_final_centavos)}/mês`;
}

export function cotacaoVencida(n: NegociacaoNoFunil, hoje: string): boolean {
  const ultima = n.ultima_cotacao;
  return ultima !== null && ultima.status === "ok" && situacaoDaValidade(ultima.valida_ate, hoje) === "vencida";
}

export const PERGUNTA_VENDA_SEM_PLANOS =
  "Esta negociação não tem cotação com planos. Marcar como venda mesmo assim?";

export const PERGUNTA_VENDA_SEM_PLANO_ESCOLHIDO =
  "A última cotação não tem plano escolhido. Marcar como venda mesmo assim?";

export interface PlanosParaVenda {
  tem_cotacao_com_planos: boolean;
  ultima_com_planos_tem_plano: boolean;
}

interface CotacaoParaVenda {
  numero: number;
  status: string;
  plano_escolhido: string | null;
}

export function planosParaVenda(cotacoes: readonly CotacaoParaVenda[]): PlanosParaVenda {
  const ultima = cotacoes
    .filter((c) => c.status === "ok")
    .reduce<CotacaoParaVenda | null>((maior, c) => (maior === null || c.numero > maior.numero ? c : maior), null);
  return { tem_cotacao_com_planos: ultima !== null, ultima_com_planos_tem_plano: (ultima?.plano_escolhido ?? null) !== null };
}

export function perguntaAntesDeMover(destino: EtapaFunil, planos: PlanosParaVenda): string | null {
  if (destino !== "venda") return null;
  if (!planos.tem_cotacao_com_planos) return PERGUNTA_VENDA_SEM_PLANOS;
  if (!planos.ultima_com_planos_tem_plano) return PERGUNTA_VENDA_SEM_PLANO_ESCOLHIDO;
  return null;
}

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

export function etapaPadrao(colunas: Record<EtapaFunil, readonly NegociacaoNoFunil[]>): EtapaFunil {
  return ETAPAS.find((etapa) => colunas[etapa].length > 0) ?? ETAPAS[0];
}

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
