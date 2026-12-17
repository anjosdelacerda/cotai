/*
 * Funil e Início. Tudo com o cliente da sessão: o RLS faz o vendedor ver só as suas negociações
 * e o admin ver todas. Listas com buscarTodas, para não parar nas 1.000 linhas.
 *
 * A mensalidade do plano escolhido só existe no retrato da cotação. O servidor lê a lista de planos
 * do retrato da última cotação e devolve só nome e mensalidade final (ver docs/decisoes.md).
 */
import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import { planoEscolhidoNoRetrato } from "@/features/cotacoes/resumo";
import { ETAPAS_ABERTAS, type EtapaMudada, type NegociacaoNoFunil } from "@/features/funil/types";
import { periodosEmSaoPaulo } from "@/features/inicio/periodos";
import { QUANTAS_RECENTES, type ResumoInicio } from "@/features/inicio/types";
import type { EtapaFunil } from "@/features/negociacoes/types";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { buscarTodas, ErroDeBanco } from "@/server/supabase/paginar";

const COLUNAS_DO_FUNIL = `
  id, etapa, etapa_mudou_em, proposta_enviada_em, marca, modelo, ano_modelo, placa, vendedor_id,
  clientes ( nome ),
  perfis ( nome ),
  ultima:cotacoes ( id, numero, criada_em, status, valida_ate, plano_escolhido, planos:retrato->planos ),
  com_planos:cotacoes ( id )
`;

/** Uma página de negociações, mais recentes na etapa primeiro. Ordem fixa, para as páginas não se repetirem. */
function paginaDoFunil(cliente: ClienteSupabase, etapas: readonly EtapaFunil[] | undefined, de: number, ate: number) {
  const consulta = cliente
    .from("negociacoes")
    .select(COLUNAS_DO_FUNIL)
    // Só a última cotação de cada negociação...
    .order("numero", { referencedTable: "ultima", ascending: false })
    .limit(1, { referencedTable: "ultima" })
    // ...e se existe alguma com planos (para a confirmação de "Venda").
    .eq("com_planos.status", "ok")
    .limit(1, { referencedTable: "com_planos" });
  return (etapas ? consulta.in("etapa", [...etapas]) : consulta)
    .order("etapa_mudou_em", { ascending: false })
    .order("id")
    .range(de, ate);
}

type LinhaDoFunil = NonNullable<Awaited<ReturnType<typeof paginaDoFunil>>["data"]>[number];

function paraNegociacaoNoFunil(linha: LinhaDoFunil): NegociacaoNoFunil {
  const ultima = linha.ultima[0];
  return {
    id: linha.id,
    etapa: linha.etapa,
    etapa_mudou_em: linha.etapa_mudou_em,
    proposta_enviada_em: linha.proposta_enviada_em,
    cliente: { nome: linha.clientes?.nome ?? "" },
    veiculo: { marca: linha.marca, modelo: linha.modelo, ano_modelo: linha.ano_modelo, placa: linha.placa },
    vendedor: { id: linha.vendedor_id, nome: linha.perfis?.nome ?? null },
    ultima_cotacao: ultima
      ? {
          id: ultima.id,
          numero: ultima.numero,
          criada_em: ultima.criada_em,
          status: ultima.status,
          valida_ate: ultima.valida_ate,
          plano: planoEscolhidoNoRetrato(ultima.planos, ultima.plano_escolhido),
        }
      : null,
    tem_cotacao_com_planos: linha.com_planos.length > 0,
  };
}

/** Negociações que quem pediu pode ver, em uma ou mais etapas (todas, se não disser). */
export async function listarNegociacoes(
  cliente: ClienteSupabase,
  etapas?: readonly EtapaFunil[],
): Promise<NegociacaoNoFunil[]> {
  const linhas = await buscarTodas("negociacoes", (de, ate) => paginaDoFunil(cliente, etapas, de, ate));
  return linhas.map(paraNegociacaoNoFunil);
}

/**
 * Muda a etapa. Qualquer etapa pode ir para qualquer outra (para corrigir um clique errado).
 * etapa_mudou_em é escrito pelo gatilho do banco, nunca aqui. null se a negociação não existe para quem pediu.
 */
export async function moverEtapa(cliente: ClienteSupabase, id: string, etapa: EtapaFunil): Promise<EtapaMudada | null> {
  const { data, error } = await cliente
    .from("negociacoes")
    .update({ etapa })
    .eq("id", id)
    .select("id, etapa, etapa_mudou_em")
    .maybeSingle();
  if (error) throw new ErroDeBanco("negociacoes", error);
  return data;
}

/** Quantas negociações a consulta conta, sem trazer as linhas. */
async function contar(
  consulta: PromiseLike<{ count: number | null; error: PostgrestError | null }>,
  onde: string,
): Promise<number> {
  const { count, error } = await consulta;
  if (error) throw new ErroDeBanco(onde, error);
  return count ?? 0;
}

/** Movimento mais recente: a mudança de etapa ou a última cotação, o que veio depois. */
function ultimoMovimento(n: NegociacaoNoFunil): string {
  const cotacao = n.ultima_cotacao?.criada_em;
  return cotacao && new Date(cotacao).getTime() > new Date(n.etapa_mudou_em).getTime() ? cotacao : n.etapa_mudou_em;
}

/** Os números do Início, contados no banco. Hoje e mês são os de São Paulo. */
export async function resumoDoInicio(cliente: ClienteSupabase, agora: Date): Promise<ResumoInicio> {
  const { hoje, mes } = periodosEmSaoPaulo(agora);
  const contagem = () => cliente.from("negociacoes").select("id", { count: "exact", head: true });

  const [total, abertas, propostasHoje, vendasHoje, vendasMes, listaAbertas] = await Promise.all([
    contar(contagem(), "negociacoes (total)"),
    contar(contagem().in("etapa", [...ETAPAS_ABERTAS]), "negociacoes (abertas)"),
    contar(
      contagem().gte("proposta_enviada_em", hoje.de).lt("proposta_enviada_em", hoje.ate),
      "negociacoes (propostas de hoje)",
    ),
    contar(
      contagem().eq("etapa", "venda").gte("etapa_mudou_em", hoje.de).lt("etapa_mudou_em", hoje.ate),
      "negociacoes (vendas de hoje)",
    ),
    contar(
      contagem().eq("etapa", "venda").gte("etapa_mudou_em", mes.de).lt("etapa_mudou_em", mes.ate),
      "negociacoes (vendas do mês)",
    ),
    listarNegociacoes(cliente, ETAPAS_ABERTAS),
  ]);

  const recentes = [...listaAbertas]
    .sort((a, b) => ultimoMovimento(b).localeCompare(ultimoMovimento(a)))
    .slice(0, QUANTAS_RECENTES);

  return {
    total_negociacoes: total,
    abertas,
    propostas_hoje: propostasHoje,
    vendas_hoje: vendasHoje,
    vendas_mes: vendasMes,
    recentes,
  };
}
