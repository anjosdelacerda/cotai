/*
 * Lê do banco o catálogo que cotar() precisa, no mesmo formato do dados.json.
 * Escolhe a regional e a tabela com as funções do domínio e só então busca as faixas
 * da tabela escolhida e a marca do veículo na lista dela.
 * Erro de consulta sempre vira exceção; nunca vira "veículo não coberto".
 */
import { escolherTabelaVigente, resolverRegional } from "@/domain/cotacao/cotar";
import { normalizar } from "@/domain/cotacao/normalizar";
import type {
  Adicional,
  Base,
  Catalogo,
  Categoria,
  ComposicaoPlano,
  Faixa,
  ListaDeVeiculos,
  MarcaNaLista,
  Plano,
  Regional,
  Servico,
  Tabela,
} from "@/domain/cotacao/tipos";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { buscarTodas, emPedacos } from "@/server/supabase/paginar";

export interface ParametrosCatalogo {
  base: string;
  uf?: string | null;
  /** AAAA-MM-DD */
  data: string;
  marca: string;
}

function agrupar<T, V>(itens: T[], chave: (item: T) => string, valor: (item: T) => V): Map<string, V[]> {
  const grupos = new Map<string, V[]>();
  for (const item of itens) {
    const k = chave(item);
    const grupo = grupos.get(k);
    if (grupo) grupo.push(valor(item));
    else grupos.set(k, [valor(item)]);
  }
  return grupos;
}

async function carregarConfiguracao(cliente: ClienteSupabase) {
  const [
    regionais,
    ufs,
    bases,
    baseRegionais,
    categorias,
    servicos,
    adicionais,
    conflitos,
    planos,
    planoRegionais,
    planoServicos,
    planoAdicionais,
    tabelas,
  ] = await Promise.all([
    buscarTodas("regionais", (de, ate) =>
      cliente.from("regionais").select("id, nome").order("id").range(de, ate),
    ),
    buscarTodas("regional_ufs", (de, ate) =>
      cliente.from("regional_ufs").select("uf, regional_id").order("uf").range(de, ate),
    ),
    buscarTodas("bases", (de, ate) =>
      cliente.from("bases").select("id, nome, publico").order("id").range(de, ate),
    ),
    buscarTodas("base_regionais", (de, ate) =>
      cliente
        .from("base_regionais")
        .select("base_id, regional_id")
        .order("base_id")
        .order("regional_id")
        .range(de, ate),
    ),
    buscarTodas("categorias", (de, ate) =>
      cliente.from("categorias").select("id, nome, tipo_veiculo, desempate").order("id").range(de, ate),
    ),
    buscarTodas("servicos", (de, ate) =>
      cliente.from("servicos").select("id, nome, tipo").order("id").range(de, ate),
    ),
    buscarTodas("adicionais", (de, ate) =>
      cliente.from("adicionais").select("id, nome, preco_centavos").order("id").range(de, ate),
    ),
    buscarTodas("adicional_conflitos", (de, ate) =>
      cliente
        .from("adicional_conflitos")
        .select("adicional_id, conflita_com_id")
        .order("adicional_id")
        .order("conflita_com_id")
        .range(de, ate),
    ),
    buscarTodas("planos", (de, ate) =>
      cliente
        .from("planos")
        .select("id, nome, descricao, tipo_veiculo, ordem")
        .order("ordem")
        .order("id")
        .range(de, ate),
    ),
    buscarTodas("plano_regionais", (de, ate) =>
      cliente
        .from("plano_regionais")
        .select("plano_id, regional_id")
        .order("plano_id")
        .order("regional_id")
        .range(de, ate),
    ),
    buscarTodas("plano_servicos", (de, ate) =>
      cliente
        .from("plano_servicos")
        .select("plano_id, regional_id, servico_id, detalhe, ordem")
        .order("plano_id")
        .order("regional_id")
        .order("ordem")
        .order("servico_id")
        .range(de, ate),
    ),
    buscarTodas("plano_adicionais", (de, ate) =>
      cliente
        .from("plano_adicionais")
        .select("plano_id, regional_id, adicional_id, preco_centavos, ordem")
        .order("plano_id")
        .order("regional_id")
        .order("ordem")
        .order("adicional_id")
        .range(de, ate),
    ),
    buscarTodas("tabelas_de_preco", (de, ate) =>
      cliente
        .from("tabelas_de_preco")
        .select(
          "id, regional_id, nome, vigente_de, vigente_ate, adesao_padrao_centavos, lista_de_veiculos_id",
        )
        .order("id")
        .range(de, ate),
    ),
  ]);

  const ufsPorRegional = agrupar(ufs, (u) => u.regional_id, (u) => u.uf);
  const regionaisPorBase = agrupar(baseRegionais, (b) => b.base_id, (b) => b.regional_id);
  const conflitosPorAdicional = agrupar(conflitos, (c) => c.adicional_id, (c) => c.conflita_com_id);
  const regionaisPorPlano = agrupar(planoRegionais, (p) => p.plano_id, (p) => p.regional_id);

  // Já vêm ordenados por plano, regional e ordem: a composição fica na ordem gravada.
  const composicoes = new Map<string, Record<string, ComposicaoPlano>>();
  const composicaoDe = (planoId: string, regionalId: string): ComposicaoPlano => {
    const doPlano = composicoes.get(planoId) ?? {};
    composicoes.set(planoId, doPlano);
    doPlano[regionalId] ??= { servicos: [], adicionais: [] };
    return doPlano[regionalId];
  };
  for (const s of planoServicos) {
    composicaoDe(s.plano_id, s.regional_id).servicos.push({ servico: s.servico_id, detalhe: s.detalhe });
  }
  for (const a of planoAdicionais) {
    composicaoDe(a.plano_id, a.regional_id).adicionais.push({
      adicional: a.adicional_id,
      preco_centavos: a.preco_centavos,
    });
  }

  return {
    regionais: regionais.map<Regional>((r) => ({ ...r, ufs: ufsPorRegional.get(r.id) ?? [] })),
    bases: bases.map<Base>((b) => ({ ...b, regionais: regionaisPorBase.get(b.id) ?? [] })),
    categorias: categorias.map<Categoria>((c) => ({ ...c })),
    servicos: servicos.map<Servico>((s) => ({ ...s })),
    adicionais: adicionais.map<Adicional>((a) => ({
      ...a,
      conflita_com: conflitosPorAdicional.get(a.id) ?? [],
    })),
    planos: planos.map<Plano>((p) => ({
      ...p,
      descricao: p.descricao ?? "",
      regionais: regionaisPorPlano.get(p.id) ?? [],
      composicao: composicoes.get(p.id) ?? {},
    })),
    tabelas: tabelas.map<Tabela>((t) => ({
      id: t.id,
      regional: t.regional_id,
      nome: t.nome,
      vigente_de: t.vigente_de,
      vigente_ate: t.vigente_ate,
      adesao_padrao_centavos: t.adesao_padrao_centavos,
      lista_de_veiculos: t.lista_de_veiculos_id,
      teto_centavos: {},
      faixas: [],
    })),
  };
}

async function carregarFaixas(cliente: ClienteSupabase, tabelaId: string): Promise<Faixa[]> {
  const faixas = await buscarTodas("faixas", (de, ate) =>
    cliente
      .from("faixas")
      .select(
        "id, categoria_id, fipe_de_centavos, fipe_ate_centavos, adesao_centavos, participacao_tipo, participacao_centavos, participacao_bps, cobra_rastreador",
      )
      .eq("tabela_id", tabelaId)
      .order("categoria_id")
      .order("fipe_de_centavos")
      .range(de, ate),
  );

  const mensalidades = new Map<number, Record<string, number>>();
  for (const ids of emPedacos(faixas.map((f) => f.id))) {
    const linhas = await buscarTodas("faixa_mensalidades", (de, ate) =>
      cliente
        .from("faixa_mensalidades")
        .select("faixa_id, plano_id, mensalidade_centavos")
        .in("faixa_id", ids)
        .order("faixa_id")
        .order("plano_id")
        .range(de, ate),
    );
    for (const m of linhas) {
      const daFaixa = mensalidades.get(m.faixa_id) ?? {};
      daFaixa[m.plano_id] = m.mensalidade_centavos;
      mensalidades.set(m.faixa_id, daFaixa);
    }
  }

  return faixas.map((f): Faixa => {
    let participacao: Faixa["participacao"];
    if (f.participacao_tipo === "fixa" && f.participacao_centavos !== null) {
      participacao = { tipo: "fixa", centavos: f.participacao_centavos };
    } else if (f.participacao_tipo === "percentual" && f.participacao_bps !== null) {
      participacao = { tipo: "percentual", bps: f.participacao_bps };
    } else {
      throw new Error(`A faixa ${f.id} da tabela ${tabelaId} está sem o valor da participação.`);
    }
    return {
      categoria: f.categoria_id,
      fipe_de_centavos: f.fipe_de_centavos,
      fipe_ate_centavos: f.fipe_ate_centavos,
      adesao_centavos: f.adesao_centavos,
      participacao,
      cobra_rastreador: f.cobra_rastreador,
      mensalidades: mensalidades.get(f.id) ?? {},
    };
  });
}

/** O teto de cada categoria é o maior "FIPE até" das suas faixas (R11). */
function tetoPorCategoria(faixas: Faixa[]): Record<string, number> {
  const teto: Record<string, number> = {};
  for (const f of faixas) teto[f.categoria] = Math.max(teto[f.categoria] ?? 0, f.fipe_ate_centavos);
  return teto;
}

/** Só a marca do veículo, em todas as categorias da lista, com seus modelos. */
async function carregarMarcaNaLista(
  cliente: ClienteSupabase,
  listaId: string,
  marca: string,
): Promise<ListaDeVeiculos> {
  const marcaNormalizada = normalizar(marca);
  if (marcaNormalizada === "") return {};

  const marcas = await buscarTodas("lista_marcas", (de, ate) =>
    cliente
      .from("lista_marcas")
      .select("id, categoria_id, marca, ano_minimo")
      .eq("lista_id", listaId)
      .eq("marca_normalizada", marcaNormalizada)
      .order("id")
      .range(de, ate),
  );

  const modelosPorMarca = new Map<number, { familias: string[]; versoes: string[] }>();
  for (const ids of emPedacos(marcas.map((m) => m.id))) {
    const modelos = await buscarTodas("lista_modelos", (de, ate) =>
      cliente
        .from("lista_modelos")
        .select("id, lista_marca_id, tipo, nome")
        .in("lista_marca_id", ids)
        .order("id")
        .range(de, ate),
    );
    for (const m of modelos) {
      const daMarca = modelosPorMarca.get(m.lista_marca_id) ?? { familias: [], versoes: [] };
      (m.tipo === "familia" ? daMarca.familias : daMarca.versoes).push(m.nome);
      modelosPorMarca.set(m.lista_marca_id, daMarca);
    }
  }

  const lista: ListaDeVeiculos = {};
  for (const m of marcas) {
    const modelos = modelosPorMarca.get(m.id) ?? { familias: [], versoes: [] };
    const naLista: MarcaNaLista = { marca: m.marca, ano_minimo: m.ano_minimo, ...modelos };
    (lista[m.categoria_id] ??= []).push(naLista);
  }
  return lista;
}

export async function carregarCatalogo(
  cliente: ClienteSupabase,
  parametros: ParametrosCatalogo,
): Promise<Catalogo> {
  const configuracao = await carregarConfiguracao(cliente);
  const catalogo: Catalogo = { ...configuracao, tabelas: [], listas_de_veiculos: {} };

  // Sem regional ou sem tabela, cotar() devolve o mesmo erro que daria com o catálogo inteiro.
  const regional = resolverRegional(configuracao, parametros.base, parametros.uf);
  if (!regional.ok) return catalogo;

  const tabela = escolherTabelaVigente(configuracao.tabelas, regional.valor.regional.id, parametros.data);
  if (!tabela) return catalogo;

  const [faixas, lista] = await Promise.all([
    carregarFaixas(cliente, tabela.id),
    carregarMarcaNaLista(cliente, tabela.lista_de_veiculos, parametros.marca),
  ]);

  catalogo.tabelas = [{ ...tabela, faixas, teto_centavos: tetoPorCategoria(faixas) }];
  catalogo.listas_de_veiculos = { [tabela.lista_de_veiculos]: lista };
  return catalogo;
}
