import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { somarDias } from "@/domain/cotacao/datas";
import type { PlanoCotado, ResultadoCotacao, ResultadoOk } from "@/domain/cotacao/tipos";
import type { Composicao, DadosDaFaixa, PlanoDetalhado, TabelaDetalhada } from "@/features/configuracao/types";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { campo, esperarErroJson, esperarStatus, lerJson, Navegador, verificar } from "./navegador";
import { lerComposicao, type AlvosDoRetrato, type RetratoDosPrecos } from "./retratoDosPrecos";

export interface AlvosDosPrecos extends AlvosDoRetrato {
  regionalDoP01: string;
  regionalDoP07: string;
  planoDoP07: string;
}

export interface ContextoDosPrecos {
  admin: Navegador;
  secreto: ClienteSupabase;
  rodada: string;
  alvos: AlvosDosPrecos;
  retrato: RetratoDosPrecos;
  planosCriados: Set<string>;
}

const AUMENTO_CENTAVOS = 1000;
const ADICIONAL_DO_P07 = "vidros_75";

export async function esperarJson<T>(resposta: Response, status: number, onde: string): Promise<T> {
  if (resposta.status !== status) {
    const corpo = await lerJson(resposta);
    throw new Error(`${onde}: status ${resposta.status} (${String(campo(corpo, "mensagem") ?? "")})`);
  }
  return (await resposta.json()) as T;
}

export function pedidoDoCaso(id: string): Record<string, unknown> {
  const dados = JSON.parse(readFileSync(resolve(process.cwd(), "docs/teste/dados.json"), "utf8")) as {
    casos_de_conferencia: { casos: { id: string; entrada: Record<string, unknown> }[] };
  };
  const caso = dados.casos_de_conferencia.casos.find((c) => c.id === id);
  if (!caso) throw new Error(`Caso ${id} não encontrado em dados.json.`);
  const entrada = Object.fromEntries(Object.entries(caso.entrada).filter(([chave]) => chave !== "data"));
  return { adesoes: {}, cupom_pct: null, ...entrada };
}

export async function calcular(nav: Navegador, caso: string): Promise<ResultadoOk> {
  const resultado = await esperarJson<ResultadoCotacao>(
    await nav.pedir("/api/cotacoes/calcular", { method: "POST", corpo: pedidoDoCaso(caso) }),
    200,
    `calcular o ${caso}`,
  );
  if (resultado.status !== "ok") throw new Error(`o ${caso} não deu ok hoje: ${resultado.status}`);
  return resultado;
}

function planoCotado(resultado: ResultadoOk, plano: string): PlanoCotado | undefined {
  return resultado.planos.find((p) => p.plano === plano);
}

const mesmo = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export async function acharAlvos(admin: Navegador, secreto: ClienteSupabase): Promise<AlvosDosPrecos> {
  const p01 = await calcular(admin, "P01");
  const p07 = await calcular(admin, "P07");
  const { data, error } = await secreto
    .from("faixas")
    .select("id")
    .eq("tabela_id", p01.tabela)
    .eq("categoria_id", p01.categoria)
    .eq("fipe_de_centavos", p01.faixa[0])
    .single();
  if (error) throw new Error(`achar a faixa do P01: ${error.message}`);
  const planoDoP07 = String(pedidoDoCaso("P07").plano);
  return {
    faixaId: data.id,
    tabelaId: p01.tabela,
    regionalDoP01: p01.regional,
    regionalDoP07: p07.regional,
    planoDoP07,
    composicoes: [
      { plano_id: planoDoP07, regional_id: p07.regional },
      { plano_id: planoDoP07, regional_id: p01.regional },
    ],
  };
}

async function lerTabelaPelaApi(admin: Navegador, id: string): Promise<TabelaDetalhada> {
  return esperarJson<TabelaDetalhada>(await admin.pedir(`/api/configuracao/tabelas/${encodeURIComponent(id)}`), 200, "ler a tabela");
}

async function dadosDaFaixaPelaApi(admin: Navegador, alvos: AlvosDosPrecos): Promise<DadosDaFaixa> {
  const tabela = await lerTabelaPelaApi(admin, alvos.tabelaId);
  const faixa = tabela.faixas.find((f) => f.id === alvos.faixaId);
  const categoria = tabela.categorias.find((c) => c.id === faixa?.categoria_id);
  if (!faixa || !categoria) throw new Error("a faixa do P01 não veio na tabela");
  const planos = tabela.planos.filter((p) => p.tipo_veiculo === categoria.tipo_veiculo);
  return {
    mensalidades: Object.fromEntries(planos.map((p) => [p.id, faixa.mensalidades[p.id] ?? null])),
    adesao_centavos: faixa.adesao_centavos,
    participacao: faixa.participacao,
    cobra_rastreador: faixa.cobra_rastreador,
    confirmado: false,
  };
}

const caminhoDaFaixa = (id: number) => `/api/configuracao/faixas/${id}`;

async function mudarFaixa(admin: Navegador, alvos: AlvosDosPrecos, dados: DadosDaFaixa): Promise<Response> {
  return admin.pedir(caminhoDaFaixa(alvos.faixaId), { method: "PATCH", corpo: dados });
}

async function cotacaoGravada(admin: Navegador, secreto: ClienteSupabase): Promise<{ id: string; texto: string } | null> {
  const { data, error } = await secreto.from("cotacoes").select("id").order("criada_em", { ascending: false }).limit(1);
  if (error) throw new Error(`achar uma cotação gravada: ${error.message}`);
  const id = data[0]?.id;
  if (!id) return null;
  const resposta = await admin.pedir(`/api/cotacoes/${encodeURIComponent(id)}`);
  return { id, texto: await esperarJson<unknown>(resposta, 200, "ler a cotação gravada").then((corpo) => JSON.stringify(corpo)) };
}

export async function conferirFaixa(contexto: ContextoDosPrecos): Promise<void> {
  const { admin, secreto, alvos } = contexto;
  console.log("\n7. Faixa de preço: mensalidade, participação, adesão e plano vazio (R12 a R15)");
  const antes = await calcular(admin, "P01");
  const escolhido = String(pedidoDoCaso("P01").plano);
  const outro = antes.planos.find((p) => p.plano !== escolhido)?.plano;
  if (!outro) throw new Error("o P01 precisa de pelo menos dois planos");
  const original = await dadosDaFaixaPelaApi(admin, alvos);
  const gravada = await cotacaoGravada(admin, secreto);
  const mensalidadeAntes = original.mensalidades[escolhido];
  if (mensalidadeAntes === null || mensalidadeAntes === undefined) throw new Error(`${escolhido} sem mensalidade na faixa do P01`);

  verificar(
    `muda a mensalidade de ${escolhido} na faixa do P01 (+${AUMENTO_CENTAVOS})`,
    esperarStatus(
      await mudarFaixa(admin, alvos, { ...original, mensalidades: { ...original.mensalidades, [escolhido]: mensalidadeAntes + AUMENTO_CENTAVOS } }),
      200,
    ),
  );
  const comMensalidade = await calcular(admin, "P01");
  verificar(`o cálculo do P01 mostra a mensalidade nova de ${escolhido}`, [
    ...(planoCotado(comMensalidade, escolhido)?.mensalidade_original_centavos === mensalidadeAntes + AUMENTO_CENTAVOS ? [] : ["não mudou"]),
    ...(mesmo(planoCotado(comMensalidade, outro), planoCotado(antes, outro)) ? [] : [`${outro} mudou junto`]),
  ]);
  if (gravada) {
    const depois = await cotacaoGravada(admin, secreto);
    verificar(`a cotação gravada ${gravada.id} continua idêntica`, depois?.id === gravada.id && depois.texto === gravada.texto ? [] : ["mudou"]);
  } else {
    verificar("achar uma cotação gravada para comparar", ["não há nenhuma cotação gravada no banco"]);
  }

  const participacao = { tipo: "fixa" as const, centavos: 150_000 };
  verificar("muda a participação para fixa de R$ 1.500,00", esperarStatus(await mudarFaixa(admin, alvos, { ...original, participacao }), 200));
  const comFixa = await calcular(admin, "P01");
  verificar(
    "o cálculo do P01 cobra a participação fixa",
    comFixa.participacao.tipo === "fixa" && comFixa.participacao.valor_centavos === 150_000 ? [] : [JSON.stringify(comFixa.participacao)],
  );

  const adesao = 30_000;
  verificar("dá à faixa uma adesão própria de R$ 300,00", esperarStatus(await mudarFaixa(admin, alvos, { ...original, adesao_centavos: adesao }), 200));
  const comAdesao = await calcular(admin, "P01");
  verificar(
    "o cálculo do P01 usa a adesão da faixa",
    planoCotado(comAdesao, escolhido)?.adesao_original_centavos === adesao ? [] : [`${planoCotado(comAdesao, escolhido)?.adesao_original_centavos}`],
  );

  verificar(
    `deixa ${outro} sem preço na faixa`,
    esperarStatus(await mudarFaixa(admin, alvos, { ...original, mensalidades: { ...original.mensalidades, [outro]: null } }), 200),
  );
  const semOutro = await calcular(admin, "P01");
  const { count } = await secreto
    .from("faixa_mensalidades")
    .select("plano_id", { count: "exact", head: true })
    .eq("faixa_id", alvos.faixaId)
    .eq("plano_id", outro);
  verificar(`${outro} sai da cotação do P01 e a linha sai do banco`, [
    ...(planoCotado(semOutro, outro) ? ["ainda aparece na cotação"] : []),
    ...(count === 0 ? [] : ["a linha continua no banco"]),
  ]);

  const tudoVazio = Object.fromEntries(Object.keys(original.mensalidades).map((id) => [id, null]));
  const linhasAntes = await secreto.from("faixa_mensalidades").select("plano_id, mensalidade_centavos").eq("faixa_id", alvos.faixaId).order("plano_id");
  verificar(
    "sem nenhum plano e sem confirmar: 409",
    await esperarErroJson(await mudarFaixa(admin, alvos, { ...original, mensalidades: tudoVazio }), 409, "faixa_sem_planos"),
  );
  const linhasDepois = await secreto.from("faixa_mensalidades").select("plano_id, mensalidade_centavos").eq("faixa_id", alvos.faixaId).order("plano_id");
  verificar("e a faixa não mudou", mesmo(linhasAntes.data, linhasDepois.data) ? [] : ["mudou"]);

  verificar("devolve a faixa pela tela", esperarStatus(await mudarFaixa(admin, alvos, original), 200));
  verificar("o cálculo do P01 volta a ser o de antes", mesmo(await calcular(admin, "P01"), antes) ? [] : ["diferente"]);
}

const caminhoDaTabela = (id: string) => `/api/configuracao/tabelas/${encodeURIComponent(id)}`;

export async function conferirTabela(contexto: ContextoDosPrecos): Promise<void> {
  const { admin, secreto, retrato } = contexto;
  console.log("\n8. Tabela de preços: adesão padrão e vigência (R4 e R14)");
  const antes = await calcular(admin, "P01");
  const original = retrato.tabela;
  const dados = {
    nome: original.nome,
    vigente_de: original.vigente_de,
    vigente_ate: original.vigente_ate,
    adesao_padrao_centavos: original.adesao_padrao_centavos,
  };
  const escolhido = String(pedidoDoCaso("P01").plano);
  const novaAdesao = original.adesao_padrao_centavos + AUMENTO_CENTAVOS;
  verificar(
    `muda a adesão padrão de ${original.id} (+${AUMENTO_CENTAVOS})`,
    esperarStatus(await admin.pedir(caminhoDaTabela(original.id), { method: "PATCH", corpo: { ...dados, adesao_padrao_centavos: novaAdesao } }), 200),
  );
  const esperada = retrato.faixa.adesao_centavos ?? novaAdesao;
  const comAdesao = await calcular(admin, "P01");
  verificar(
    retrato.faixa.adesao_centavos === null ? "o P01 usa a adesão padrão nova" : "o P01 mantém a adesão própria da faixa",
    planoCotado(comAdesao, escolhido)?.adesao_original_centavos === esperada ? [] : [`${planoCotado(comAdesao, escolhido)?.adesao_original_centavos}, esperado ${esperada}`],
  );
  verificar("devolve a adesão padrão", esperarStatus(await admin.pedir(caminhoDaTabela(original.id), { method: "PATCH", corpo: dados }), 200));

  const ontem = somarDias(antes.data, -1);
  verificar(
    `encerrar ontem (${ontem}) deixa a regional sem tabela hoje: 409`,
    await esperarErroJson(
      await admin.pedir(caminhoDaTabela(original.id), { method: "PATCH", corpo: { ...dados, vigente_ate: ontem } }),
      409,
      "regional_sem_tabela_hoje",
    ),
  );
  verificar(
    "data final antes da inicial: 400",
    await esperarErroJson(
      await admin.pedir(caminhoDaTabela(original.id), { method: "PATCH", corpo: { ...dados, vigente_ate: somarDias(original.vigente_de, -1) } }),
      400,
      "entrada_invalida",
    ),
  );
  const { data: agora, error } = await secreto
    .from("tabelas_de_preco")
    .select("id, nome, vigente_de, vigente_ate, adesao_padrao_centavos")
    .eq("id", original.id)
    .single();
  verificar("a tabela no banco continua igual à original", error ? [error.message] : mesmo(agora, original) ? [] : ["diferente"]);
  verificar("o cálculo do P01 continua o de antes", mesmo(await calcular(admin, "P01"), antes) ? [] : ["diferente"]);

  const lista = await esperarJson<{ id: string; situacao: string }[]>(await admin.pedir("/api/configuracao/tabelas"), 200, "listar as tabelas");
  verificar(`a lista mostra ${original.id} como vigente`, lista.find((t) => t.id === original.id)?.situacao === "vigente" ? [] : ["não está vigente"]);
}

const caminhoDoPlano = (id: string) => `/api/configuracao/planos/${encodeURIComponent(id)}`;
const caminhoDaComposicao = (plano: string, regional: string) => `${caminhoDoPlano(plano)}/composicao/${encodeURIComponent(regional)}`;

async function lerPlanoPelaApi(admin: Navegador, id: string): Promise<PlanoDetalhado> {
  return esperarJson<PlanoDetalhado>(await admin.pedir(caminhoDoPlano(id)), 200, `ler o plano ${id}`);
}

export async function conferirComposicao(contexto: ContextoDosPrecos): Promise<void> {
  const { admin, secreto, alvos, retrato } = contexto;
  const plano = alvos.planoDoP07;
  console.log(`\n9. Composição de ${plano}: muda só a regional escolhida (R18)`);
  const p07Antes = await calcular(admin, "P07");
  const p01Antes = await calcular(admin, "P01");
  const atual = (await lerPlanoPelaApi(admin, plano)).composicoes[alvos.regionalDoP07];
  if (!atual) throw new Error(`${plano} sem composição em ${alvos.regionalDoP07}`);
  const adicional = atual.adicionais.find((a) => a.adicional_id === ADICIONAL_DO_P07);
  if (!adicional) throw new Error(`${ADICIONAL_DO_P07} não está em ${plano} na regional do P07`);

  const nova: Composicao = {
    servicos: [...atual.servicos].reverse(),
    adicionais: atual.adicionais.map((a) =>
      a.adicional_id === ADICIONAL_DO_P07 ? { ...a, preco_centavos: a.preco_centavos + AUMENTO_CENTAVOS } : a,
    ),
  };
  verificar(
    `inverte os serviços e sobe ${ADICIONAL_DO_P07} em ${alvos.regionalDoP07}`,
    esperarStatus(await admin.pedir(caminhoDaComposicao(plano, alvos.regionalDoP07), { method: "PUT", corpo: nova }), 200),
  );
  const lida = (await lerPlanoPelaApi(admin, plano)).composicoes[alvos.regionalDoP07];
  verificar("a tela lê a composição na ordem gravada", mesmo(lida, nova) ? [] : ["diferente"]);

  const p07Depois = await calcular(admin, "P07");
  const antesNoP07 = planoCotado(p07Antes, plano);
  const depoisNoP07 = planoCotado(p07Depois, plano);
  verificar(`o P07 cobra o preço novo e lista os serviços na ordem nova`, [
    ...(depoisNoP07?.mensalidade_final_centavos === (antesNoP07?.mensalidade_final_centavos ?? 0) + AUMENTO_CENTAVOS ? [] : ["mensalidade não subiu"]),
    ...(mesmo(depoisNoP07?.servicos, [...(antesNoP07?.servicos ?? [])].reverse()) ? [] : ["ordem dos serviços não mudou"]),
  ]);

  const outraRegional = retrato.composicoes.find((c) => c.regional_id === alvos.regionalDoP01);
  const outraAgora = await lerComposicao(secreto, plano, alvos.regionalDoP01);
  verificar(`a composição em ${alvos.regionalDoP01} não mudou no banco`, mesmo(outraAgora, outraRegional) ? [] : ["mudou"]);
  verificar("o cálculo do P01 não mudou", mesmo(await calcular(admin, "P01"), p01Antes) ? [] : ["mudou"]);

  verificar(
    "devolve a composição pela tela",
    esperarStatus(await admin.pedir(caminhoDaComposicao(plano, alvos.regionalDoP07), { method: "PUT", corpo: atual }), 200),
  );
  verificar("o cálculo do P07 volta a ser o de antes", mesmo(await calcular(admin, "P07"), p07Antes) ? [] : ["diferente"]);
}

async function contarLinhas(secreto: ClienteSupabase, planoId: string): Promise<string[]> {
  const tabelas = ["plano_regionais", "plano_servicos", "plano_adicionais"] as const;
  const sobras: string[] = [];
  const { count: planos } = await secreto.from("planos").select("id", { count: "exact", head: true }).eq("id", planoId);
  if (planos !== 0) sobras.push("planos");
  for (const tabela of tabelas) {
    const { count, error } = await secreto.from(tabela).select("plano_id", { count: "exact", head: true }).eq("plano_id", planoId);
    if (error) sobras.push(`${tabela}: ${error.message}`);
    else if (count !== 0) sobras.push(`${count} em ${tabela}`);
  }
  return sobras;
}

export async function conferirPlanoTemporario(contexto: ContextoDosPrecos): Promise<void> {
  const { admin, secreto, alvos, rodada, planosCriados, retrato } = contexto;
  console.log("\n10. Plano temporário: criar, editar, montar e excluir");
  const p07Antes = await calcular(admin, "P07");
  const nome = `Plano teste ${rodada}`;
  const { id } = await esperarJson<{ id: string }>(
    await admin.pedir("/api/configuracao/planos", { method: "POST", corpo: { nome, descricao: "Teste", tipo_veiculo: "carro", ordem: 999 } }),
    201,
    "criar o plano temporário",
  );
  planosCriados.add(id);
  verificar(`cria o plano ${id}`, (await contarLinhas(secreto, id)).includes("planos") ? [] : ["não está no banco"]);

  const dados = { nome: `${nome} editado`, descricao: "Teste", ordem: 998, regionais: [alvos.regionalDoP07] };
  verificar(
    "o tipo de veículo não muda depois de criado: 400",
    await esperarErroJson(await admin.pedir(caminhoDoPlano(id), { method: "PATCH", corpo: { ...dados, tipo_veiculo: "moto" } }), 400, "entrada_invalida"),
  );
  verificar("edita nome, ordem e regionais", esperarStatus(await admin.pedir(caminhoDoPlano(id), { method: "PATCH", corpo: dados }), 200));

  const servico = retrato.composicoes[0]?.servicos[0]?.servico_id;
  if (!servico) throw new Error("não achei um serviço para a composição de teste");
  const composicao: Composicao = {
    servicos: [{ servico_id: servico, detalhe: "Teste" }],
    adicionais: [{ adicional_id: ADICIONAL_DO_P07, preco_centavos: 1234 }],
  };
  verificar("monta a composição", esperarStatus(await admin.pedir(caminhoDaComposicao(id, alvos.regionalDoP07), { method: "PUT", corpo: composicao }), 200));
  const lido = await lerPlanoPelaApi(admin, id);
  verificar("a tela lê o plano como gravado", [
    ...(lido.nome === dados.nome && lido.ordem === dados.ordem && lido.tipo_veiculo === "carro" ? [] : ["dados diferentes"]),
    ...(mesmo(lido.regionais.map((r) => r.id), dados.regionais) ? [] : ["regionais diferentes"]),
    ...(mesmo(lido.composicoes[alvos.regionalDoP07], composicao) ? [] : ["composição diferente"]),
  ]);
  verificar("sem preço nas faixas, o plano não aparece na cotação (R12)", mesmo(await calcular(admin, "P07"), p07Antes) ? [] : ["a cotação mudou"]);

  verificar("exclui o plano temporário", esperarStatus(await admin.pedir(caminhoDoPlano(id), { method: "DELETE" }), 200));
  const sobras = await contarLinhas(secreto, id);
  if (sobras.length === 0) planosCriados.delete(id);
  verificar("o banco apagou o plano, as regionais e a composição dele", sobras.map((s) => `sobrou ${s}`));
}

export async function conferirPlanoEmUso(contexto: ContextoDosPrecos): Promise<void> {
  const { admin, secreto } = contexto;
  console.log("\n11. Plano da Liga com preço em faixa não é excluído (409)");
  const { data, error } = await secreto.from("faixa_mensalidades").select("plano_id, faixa_id").order("faixa_id").limit(1);
  if (error) throw new Error(`ler faixa_mensalidades: ${error.message}`);
  const linha = data[0];
  if (!linha) {
    verificar("achar um plano em uso", ["nenhuma linha em faixa_mensalidades. Não tentei excluir nada."]);
    return;
  }
  const resposta = await admin.pedir(caminhoDoPlano(linha.plano_id), { method: "DELETE" });
  const corpo = await lerJson(resposta.clone());
  verificar(`planos ${linha.plano_id} (segurado por faixa_mensalidades da faixa ${linha.faixa_id}): 409 explicando onde`, [
    ...(await esperarErroJson(resposta, 409, "em_uso")),
    ...(String(campo(corpo, "mensagem") ?? "").includes("faixas de preço") ? [] : ["mensagem sem o lugar"]),
  ]);
  const { count } = await secreto.from("planos").select("id", { count: "exact", head: true }).eq("id", linha.plano_id);
  verificar(`planos ${linha.plano_id}: continua no banco`, count === 1 ? [] : ["SUMIU"]);
}

export function rotasDosPrecos(alvos: AlvosDosPrecos): [string, string][] {
  const plano = alvos.planoDoP07;
  return [
    ["GET", "/api/configuracao/planos"],
    ["POST", "/api/configuracao/planos"],
    ["GET", caminhoDoPlano(plano)],
    ["PATCH", caminhoDoPlano(plano)],
    ["DELETE", caminhoDoPlano(plano)],
    ["PUT", caminhoDaComposicao(plano, alvos.regionalDoP07)],
    ["GET", "/api/configuracao/tabelas"],
    ["GET", caminhoDaTabela(alvos.tabelaId)],
    ["PATCH", caminhoDaTabela(alvos.tabelaId)],
    ["PATCH", caminhoDaFaixa(alvos.faixaId)],
  ];
}
