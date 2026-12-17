import "server-only";
import { formatarData } from "@/features/cotacoes/formatos";
import { faixaSemPlanos, mudancasDeMensalidades, regionalFicaSemTabela, situacaoDaTabela } from "@/features/configuracao/precos";
import type {
  CategoriaDaTabela,
  DadosDaFaixa,
  DadosDaTabela,
  FaixaDetalhada,
  TabelaDaLista,
  TabelaDetalhada,
  VigenciaDeTabela,
} from "@/features/configuracao/types";
import { ErroHttp } from "@/server/http/respostas";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { buscarTodas } from "@/server/supabase/paginar";
import { falhou, nomesDasRegionais } from "./configuracao.repositorio";

const COLUNAS_DA_TABELA = "id, nome, regional_id, vigente_de, vigente_ate, adesao_padrao_centavos, lista_de_veiculos_id";

async function todasAsTabelas(cliente: ClienteSupabase) {
  return buscarTodas("tabelas_de_preco", (de, ate) =>
    cliente.from("tabelas_de_preco").select(COLUNAS_DA_TABELA).order("regional_id").order("vigente_de").order("id").range(de, ate),
  );
}

type LinhaDaTabela = Awaited<ReturnType<typeof todasAsTabelas>>[number];

function vigencia(t: Pick<LinhaDaTabela, "id" | "regional_id" | "vigente_de" | "vigente_ate">): VigenciaDeTabela {
  return { id: t.id, regional_id: t.regional_id, vigente_de: t.vigente_de, vigente_ate: t.vigente_ate };
}

function paraLista(t: LinhaDaTabela, todas: LinhaDaTabela[], nomes: Map<string, string>, hoje: string): TabelaDaLista {
  return {
    id: t.id,
    nome: t.nome,
    regional: { id: t.regional_id, nome: nomes.get(t.regional_id) ?? t.regional_id },
    vigente_de: t.vigente_de,
    vigente_ate: t.vigente_ate,
    adesao_padrao_centavos: t.adesao_padrao_centavos,
    situacao: situacaoDaTabela(vigencia(t), todas.map(vigencia), hoje),
  };
}

export async function listarTabelas(cliente: ClienteSupabase, hoje: string): Promise<TabelaDaLista[]> {
  const [todas, nomes] = await Promise.all([todasAsTabelas(cliente), nomesDasRegionais(cliente)]);
  return todas
    .map((t) => paraLista(t, todas, nomes, hoje))
    .sort((a, b) => a.regional.nome.localeCompare(b.regional.nome) || b.vigente_de.localeCompare(a.vigente_de));
}

function participacaoDaLinha(linha: {
  participacao_tipo: "fixa" | "percentual";
  participacao_centavos: number | null;
  participacao_bps: number | null;
}): FaixaDetalhada["participacao"] {
  return linha.participacao_tipo === "fixa"
    ? { tipo: "fixa", centavos: linha.participacao_centavos ?? 0 }
    : { tipo: "percentual", bps: linha.participacao_bps ?? 0 };
}

export async function lerTabela(cliente: ClienteSupabase, id: string, hoje: string): Promise<TabelaDetalhada | null> {
  const [todas, nomes] = await Promise.all([todasAsTabelas(cliente), nomesDasRegionais(cliente)]);
  const tabela = todas.find((t) => t.id === id);
  if (!tabela) return null;

  const [faixas, categorias, planos, planoRegionais] = await Promise.all([
    buscarTodas("faixas", (de, ate) =>
      cliente
        .from("faixas")
        .select(
          "id, categoria_id, fipe_de_centavos, fipe_ate_centavos, adesao_centavos, participacao_tipo, participacao_centavos, participacao_bps, cobra_rastreador, faixa_mensalidades ( plano_id, mensalidade_centavos )",
        )
        .eq("tabela_id", id)
        .order("categoria_id")
        .order("fipe_de_centavos")
        .range(de, ate),
    ),
    buscarTodas("categorias", (de, ate) =>
      cliente.from("categorias").select("id, nome, tipo_veiculo, desempate").order("desempate").order("id").range(de, ate),
    ),
    buscarTodas("planos", (de, ate) =>
      cliente.from("planos").select("id, nome, tipo_veiculo, ordem").order("ordem").order("id").range(de, ate),
    ),
    buscarTodas("plano_regionais", (de, ate) =>
      cliente.from("plano_regionais").select("plano_id").eq("regional_id", tabela.regional_id).order("plano_id").range(de, ate),
    ),
  ]);

  const detalhadas: FaixaDetalhada[] = faixas.map((f) => ({
    id: f.id,
    categoria_id: f.categoria_id,
    fipe_de_centavos: f.fipe_de_centavos,
    fipe_ate_centavos: f.fipe_ate_centavos,
    adesao_centavos: f.adesao_centavos,
    participacao: participacaoDaLinha(f),
    cobra_rastreador: f.cobra_rastreador,
    mensalidades: Object.fromEntries(f.faixa_mensalidades.map((m) => [m.plano_id, m.mensalidade_centavos])),
  }));
  const categoriasDaTabela: CategoriaDaTabela[] = categorias
    .filter((c) => detalhadas.some((f) => f.categoria_id === c.id))
    .map((c) => ({
      id: c.id,
      nome: c.nome,
      tipo_veiculo: c.tipo_veiculo,
      teto_centavos: Math.max(...detalhadas.filter((f) => f.categoria_id === c.id).map((f) => f.fipe_ate_centavos)),
    }));
  const tipos = new Set(categoriasDaTabela.map((c) => c.tipo_veiculo));
  const atendem = new Set(planoRegionais.map((p) => p.plano_id));

  return {
    ...paraLista(tabela, todas, nomes, hoje),
    lista_de_veiculos: tabela.lista_de_veiculos_id,
    categorias: categoriasDaTabela,
    faixas: detalhadas,
    planos: planos
      .filter((p) => tipos.has(p.tipo_veiculo))
      .map((p) => ({ id: p.id, nome: p.nome, tipo_veiculo: p.tipo_veiculo, atende_a_regional: atendem.has(p.id) })),
  };
}

export async function alterarTabela(cliente: ClienteSupabase, id: string, dados: DadosDaTabela, hoje: string): Promise<boolean> {
  const todas = await todasAsTabelas(cliente);
  const tabela = todas.find((t) => t.id === id);
  if (!tabela) return false;
  const editada = { ...vigencia(tabela), vigente_de: dados.vigente_de, vigente_ate: dados.vigente_ate };
  if (!dados.confirmado && regionalFicaSemTabela(todas.map(vigencia), editada, hoje)) {
    const nomes = await nomesDasRegionais(cliente);
    throw new ErroHttp(
      409,
      "regional_sem_tabela_hoje",
      `Com essas datas, a regional ${nomes.get(tabela.regional_id) ?? tabela.regional_id} fica sem tabela hoje (${formatarData(hoje)}) e as cotações dela vão dar erro.`,
    );
  }
  const { error } = await cliente
    .from("tabelas_de_preco")
    .update({
      nome: dados.nome,
      vigente_de: dados.vigente_de,
      vigente_ate: dados.vigente_ate,
      adesao_padrao_centavos: dados.adesao_padrao_centavos,
    })
    .eq("id", id);
  if (error) falhou("tabelas_de_preco", error);
  return true;
}

async function planosDoTipoDaFaixa(cliente: ClienteSupabase, faixaId: number) {
  const { data: faixa, error } = await cliente.from("faixas").select("id, categorias ( tipo_veiculo )").eq("id", faixaId).maybeSingle();
  if (error) falhou("faixas", error);
  if (!faixa?.categorias) return null;
  const { data: planos, error: erroPlanos } = await cliente.from("planos").select("id").eq("tipo_veiculo", faixa.categorias.tipo_veiculo);
  if (erroPlanos) falhou("planos", erroPlanos);
  return new Set(planos.map((p) => p.id));
}

export async function alterarFaixa(cliente: ClienteSupabase, id: number, dados: DadosDaFaixa): Promise<boolean> {
  const doTipo = await planosDoTipoDaFaixa(cliente, id);
  if (!doTipo) return false;
  if (Object.keys(dados.mensalidades).some((plano) => !doTipo.has(plano))) {
    throw new ErroHttp(400, "entrada_invalida", "Só dá para dar preço aos planos do tipo de veículo desta categoria.");
  }
  if (!dados.confirmado && faixaSemPlanos(dados.mensalidades)) {
    throw new ErroHttp(409, "faixa_sem_planos", "Sem nenhum plano, esta faixa vai dar erro ao cotar (R13).");
  }

  const { error } = await cliente
    .from("faixas")
    .update({
      adesao_centavos: dados.adesao_centavos,
      participacao_tipo: dados.participacao.tipo,
      participacao_centavos: dados.participacao.tipo === "fixa" ? dados.participacao.centavos : null,
      participacao_bps: dados.participacao.tipo === "percentual" ? dados.participacao.bps : null,
      cobra_rastreador: dados.cobra_rastreador,
    })
    .eq("id", id);
  if (error) falhou("faixas", error);

  const { gravar, remover } = mudancasDeMensalidades(dados.mensalidades);
  if (gravar.length > 0) {
    const { error: erroGravar } = await cliente
      .from("faixa_mensalidades")
      .upsert(gravar.map((g) => ({ faixa_id: id, ...g })), { onConflict: "faixa_id,plano_id" });
    if (erroGravar) falhou("faixa_mensalidades", erroGravar);
  }
  if (remover.length > 0) {
    const { error: erroRemover } = await cliente.from("faixa_mensalidades").delete().eq("faixa_id", id).in("plano_id", remover);
    if (erroRemover) falhou("faixa_mensalidades", erroRemover);
  }
  return true;
}
