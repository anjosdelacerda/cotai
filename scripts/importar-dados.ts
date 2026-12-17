/*
 * Carrega docs/teste/dados.json no Supabase (npm run banco:importar).
 * Pode rodar de novo: upsert pelos ids; marcas de cada lista e faixas de cada tabela são
 * apagadas e regravadas. Para no primeiro erro, dizendo a tabela.
 */
import type { PostgrestError } from "@supabase/supabase-js";
import { normalizar } from "@/domain/cotacao/normalizar";
import { dados } from "@/domain/cotacao/testes/dadosReais";
import { criarClienteSecreto } from "@/server/supabase/criarClienteSecreto";
import type { Database } from "@/types/database.types";
import { exigir, executar } from "./apoio/ambiente";
import { contarNoBanco, contarNoJson, TABELAS_CONTADAS } from "./apoio/contagens";

type Tabelas = Database["public"]["Tables"];
type Linha<T extends keyof Tabelas> = Tabelas[T]["Insert"];

const LOTE = 500;

const cliente = criarClienteSecreto({
  url: exigir("NEXT_PUBLIC_SUPABASE_URL"),
  chaveSecreta: exigir("SUPABASE_SECRET_KEY"),
});

function emLotes<T>(linhas: T[]): T[][] {
  const lotes: T[][] = [];
  for (let i = 0; i < linhas.length; i += LOTE) lotes.push(linhas.slice(i, i + LOTE));
  return lotes;
}

function falhou(tabela: string, erro: PostgrestError): never {
  throw new Error(`Falhou ao gravar em "${tabela}": ${erro.message} (código ${erro.code})`);
}

function mostrar(tabela: string, quantidade: number): void {
  console.log(`  ${tabela.padEnd(22)} ${quantidade}`);
}

async function gravar<T extends keyof Tabelas>(
  tabela: T,
  linhas: Linha<T>[],
  chave: string,
): Promise<void> {
  for (const lote of emLotes(linhas)) {
    // As linhas já foram conferidas pelo tipo Linha<T> de quem chama; o supabase-js não consegue
    // relacionar o tipo com uma tabela genérica T, por isso o "as never" só nesta chamada.
    const { error } = await cliente.from(tabela).upsert(lote as never, { onConflict: chave });
    if (error) falhou(tabela, error);
  }
  mostrar(tabela, linhas.length);
}

async function apagar(tabela: "lista_marcas" | "faixas", coluna: string, valor: string): Promise<void> {
  const { error } = await cliente.from(tabela).delete().eq(coluna, valor);
  if (error) falhou(tabela, error);
}

async function importarConfiguracao(): Promise<void> {
  await gravar("regionais", dados.regionais.map((r) => ({ id: r.id, nome: r.nome })), "id");
  await gravar(
    "regional_ufs",
    dados.regionais.flatMap((r) => r.ufs.map((uf) => ({ uf, regional_id: r.id }))),
    "uf",
  );
  await gravar(
    "bases",
    dados.bases.map((b) => ({ id: b.id, nome: b.nome, publico: b.publico })),
    "id",
  );
  await gravar(
    "base_regionais",
    dados.bases.flatMap((b) => b.regionais.map((regional_id) => ({ base_id: b.id, regional_id }))),
    "base_id,regional_id",
  );
  await gravar(
    "categorias",
    dados.categorias.map((c) => ({
      id: c.id,
      nome: c.nome,
      tipo_veiculo: c.tipo_veiculo,
      desempate: c.desempate,
    })),
    "id",
  );
  await gravar(
    "servicos",
    dados.servicos.map((s) => ({ id: s.id, nome: s.nome, tipo: s.tipo })),
    "id",
  );
  await gravar(
    "adicionais",
    dados.adicionais.map((a) => ({ id: a.id, nome: a.nome, preco_centavos: a.preco_centavos })),
    "id",
  );
  await gravar(
    "adicional_conflitos",
    dados.adicionais.flatMap((a) =>
      a.conflita_com.map((conflita_com_id) => ({ adicional_id: a.id, conflita_com_id })),
    ),
    "adicional_id,conflita_com_id",
  );
}

async function importarPlanos(): Promise<void> {
  await gravar(
    "planos",
    dados.planos.map((p) => ({
      id: p.id,
      nome: p.nome,
      descricao: p.descricao,
      tipo_veiculo: p.tipo_veiculo,
      ordem: p.ordem,
    })),
    "id",
  );
  await gravar(
    "plano_regionais",
    dados.planos.flatMap((p) => p.regionais.map((regional_id) => ({ plano_id: p.id, regional_id }))),
    "plano_id,regional_id",
  );

  const composicoes = dados.planos.flatMap((p) =>
    Object.entries(p.composicao).map(([regional_id, composicao]) => ({
      plano_id: p.id,
      regional_id,
      composicao,
    })),
  );

  await gravar(
    "plano_servicos",
    composicoes.flatMap(({ plano_id, regional_id, composicao }) =>
      composicao.servicos.map((item, ordem) => ({
        plano_id,
        regional_id,
        servico_id: item.servico,
        detalhe: item.detalhe ?? null,
        ordem,
      })),
    ),
    "plano_id,regional_id,servico_id",
  );
  await gravar(
    "plano_adicionais",
    composicoes.flatMap(({ plano_id, regional_id, composicao }) =>
      composicao.adicionais.map((item, ordem) => ({
        plano_id,
        regional_id,
        adicional_id: item.adicional,
        preco_centavos: item.preco_centavos,
        ordem,
      })),
    ),
    "plano_id,regional_id,adicional_id",
  );
}

async function importarListas(): Promise<void> {
  const listas = Object.entries(dados.listas_de_veiculos);
  await gravar("listas_de_veiculos", listas.map(([id]) => ({ id })), "id");

  for (const [listaId] of listas) await apagar("lista_marcas", "lista_id", listaId);

  const marcas = listas.flatMap(([lista_id, lista]) =>
    Object.entries(lista).flatMap(([categoria_id, itens]) =>
      itens.map((item) => ({
        linha: {
          lista_id,
          categoria_id,
          marca: item.marca,
          marca_normalizada: normalizar(item.marca),
          ano_minimo: item.ano_minimo,
        },
        item,
      })),
    ),
  );

  const chave = (lista: string, categoria: string, marcaNormalizada: string) =>
    `${lista}|${categoria}|${marcaNormalizada}`;
  const idDaMarca = new Map<string, number>();

  for (const lote of emLotes(marcas)) {
    const { data, error } = await cliente
      .from("lista_marcas")
      .insert(lote.map((m) => m.linha))
      .select("id, lista_id, categoria_id, marca_normalizada");
    if (error) falhou("lista_marcas", error);
    for (const m of data) idDaMarca.set(chave(m.lista_id, m.categoria_id, m.marca_normalizada), m.id);
  }
  mostrar("lista_marcas", marcas.length);

  const modelos: Linha<"lista_modelos">[] = marcas.flatMap(({ linha, item }) => {
    const lista_marca_id = idDaMarca.get(chave(linha.lista_id, linha.categoria_id, linha.marca_normalizada));
    if (lista_marca_id === undefined) {
      throw new Error(`Falhou em "lista_marcas": a marca ${linha.marca} não voltou do banco.`);
    }
    return [
      ...item.familias.map((nome) => ({
        lista_marca_id,
        tipo: "familia" as const,
        nome,
        nome_normalizado: normalizar(nome),
      })),
      ...item.versoes.map((nome) => ({
        lista_marca_id,
        tipo: "versao" as const,
        nome,
        nome_normalizado: normalizar(nome),
      })),
    ];
  });

  for (const lote of emLotes(modelos)) {
    const { error } = await cliente.from("lista_modelos").insert(lote);
    if (error) falhou("lista_modelos", error);
  }
  mostrar("lista_modelos", modelos.length);
}

async function importarTabelas(): Promise<void> {
  await gravar(
    "tabelas_de_preco",
    dados.tabelas.map((t) => ({
      id: t.id,
      regional_id: t.regional,
      nome: t.nome,
      vigente_de: t.vigente_de,
      vigente_ate: t.vigente_ate,
      adesao_padrao_centavos: t.adesao_padrao_centavos,
      lista_de_veiculos_id: t.lista_de_veiculos,
    })),
    "id",
  );

  for (const t of dados.tabelas) await apagar("faixas", "tabela_id", t.id);

  const faixas = dados.tabelas.flatMap((t) =>
    t.faixas.map((f) => ({
      linha: {
        tabela_id: t.id,
        categoria_id: f.categoria,
        fipe_de_centavos: f.fipe_de_centavos,
        fipe_ate_centavos: f.fipe_ate_centavos,
        adesao_centavos: f.adesao_centavos,
        participacao_tipo: f.participacao.tipo,
        participacao_centavos: f.participacao.tipo === "fixa" ? f.participacao.centavos : null,
        participacao_bps: f.participacao.tipo === "percentual" ? f.participacao.bps : null,
        cobra_rastreador: f.cobra_rastreador,
      },
      mensalidades: f.mensalidades,
    })),
  );

  const chave = (tabela: string, categoria: string, fipeDe: number) => `${tabela}|${categoria}|${fipeDe}`;
  const idDaFaixa = new Map<string, number>();

  for (const lote of emLotes(faixas)) {
    const { data, error } = await cliente
      .from("faixas")
      .insert(lote.map((f) => f.linha))
      .select("id, tabela_id, categoria_id, fipe_de_centavos");
    if (error) falhou("faixas", error);
    for (const f of data) idDaFaixa.set(chave(f.tabela_id, f.categoria_id, f.fipe_de_centavos), f.id);
  }
  mostrar("faixas", faixas.length);

  const mensalidades: Linha<"faixa_mensalidades">[] = faixas.flatMap(({ linha, mensalidades: m }) => {
    const faixa_id = idDaFaixa.get(chave(linha.tabela_id, linha.categoria_id, linha.fipe_de_centavos));
    if (faixa_id === undefined) {
      throw new Error(`Falhou em "faixas": a faixa de ${linha.tabela_id} não voltou do banco.`);
    }
    return Object.entries(m).map(([plano_id, mensalidade_centavos]) => ({
      faixa_id,
      plano_id,
      mensalidade_centavos,
    }));
  });

  for (const lote of emLotes(mensalidades)) {
    const { error } = await cliente.from("faixa_mensalidades").insert(lote);
    if (error) falhou("faixa_mensalidades", error);
  }
  mostrar("faixa_mensalidades", mensalidades.length);
}

async function conferirContagens(): Promise<void> {
  const esperado = contarNoJson(dados);
  const noBanco = await contarNoBanco(cliente);

  console.log("\nConferência das quantidades (banco x dados.json):");
  const divergentes = TABELAS_CONTADAS.filter((t) => noBanco[t] !== esperado[t]);
  for (const t of TABELAS_CONTADAS) {
    const situacao = noBanco[t] === esperado[t] ? "OK" : "DIVERGE";
    console.log(`  ${situacao.padEnd(8)} ${t.padEnd(22)} banco ${noBanco[t]}  esperado ${esperado[t]}`);
  }

  if (divergentes.length > 0) {
    throw new Error(`Quantidades divergentes em: ${divergentes.join(", ")}.`);
  }
  console.log(`\nTudo certo: ${TABELAS_CONTADAS.length} tabelas com a quantidade esperada.`);
}

executar(async () => {
  console.log("Gravando o dados.json no banco:");
  await importarConfiguracao();
  await importarPlanos();
  await importarListas();
  await importarTabelas();
  await conferirContagens();
});
