import { randomUUID } from "node:crypto";
import { rmSync } from "node:fs";
import type { ResultadoCotacao } from "@/domain/cotacao/tipos";
import type { UsuarioSessao } from "@/features/auth/types";
import { idDoNome } from "@/features/configuracao/regras";
import type { Adicional, Base, Regional, Servico, UsuarioDaLista } from "@/features/configuracao/types";
import { NOMES_DOS_ESTADOS } from "@/features/negociacoes/estados";
import { criarClienteSecreto, type ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { exigir, executar } from "./apoio/ambiente";
import {
  campo,
  encerrar,
  entrar,
  esperarErroJson,
  esperarStatus,
  exigirAppNoAr,
  lerJson,
  Navegador,
  verificar,
  type Credenciais,
} from "./apoio/navegador";
import {
  acharAlvos,
  conferirComposicao,
  conferirFaixa,
  conferirPlanoEmUso,
  conferirPlanoTemporario,
  conferirTabela,
  esperarJson as json,
  pedidoDoCaso,
  rotasDosPrecos,
  type AlvosDosPrecos,
} from "./apoio/planosETabelas";
import { devolverRetrato, diferencasDoRetrato, guardarNoDisco, lerRetrato, type RetratoDosPrecos } from "./apoio/retratoDosPrecos";

type Recurso = "regionais" | "bases" | "servicos" | "adicionais";

interface LinhaDePreco {
  plano_id: string;
  regional_id: string;
  preco_centavos: number;
}

interface PerfilOriginal {
  id: string;
  nome: string;
  whatsapp: string;
  base_id: string;
  papel: "vendedor" | "admin";
  ativo: boolean;
}

interface Originais {
  adicional: { id: string; preco_centavos: number; linhas: LinhaDePreco[] } | null;
  vendedor: PerfilOriginal | null;
  precos: RetratoDosPrecos | null;
  arquivo: string | null;
}

const criados: Record<Recurso, Set<string>> = {
  regionais: new Set(),
  bases: new Set(),
  servicos: new Set(),
  adicionais: new Set(),
};
const originais: Originais = { adicional: null, vendedor: null, precos: null, arquivo: null };
const planosCriados = new Set<string>();
const rodada = randomUUID().slice(0, 6);
const ADICIONAL_DO_P07 = "vidros_75";
const AUMENTO_CENTAVOS = 1000;

const caminho = (recurso: string, id?: string) =>
  id === undefined ? `/api/configuracao/${recurso}` : `/api/configuracao/${recurso}/${encodeURIComponent(id)}`;

async function criar(admin: Navegador, recurso: Recurso, corpo: unknown): Promise<string> {
  const { id } = await json<{ id: string }>(await admin.pedir(caminho(recurso), { method: "POST", corpo }), 201, `criar em ${recurso}`);
  criados[recurso].add(id);
  return id;
}

async function listar<T>(nav: Navegador, recurso: Recurso | "usuarios"): Promise<T[]> {
  return json<T[]>(await nav.pedir(caminho(recurso)), 200, `listar ${recurso}`);
}

async function linhaNoBanco(secreto: ClienteSupabase, tabela: Recurso, id: string): Promise<boolean> {
  const { data, error } = await secreto.from(tabela).select("id").eq("id", id).maybeSingle();
  if (error) throw new Error(`ler ${tabela}: ${error.message}`);
  return data !== null;
}

async function precosDoAdicional(secreto: ClienteSupabase, id: string): Promise<{ preco_centavos: number; linhas: LinhaDePreco[] }> {
  const { data: adicional, error } = await secreto.from("adicionais").select("preco_centavos").eq("id", id).single();
  if (error) throw new Error(`ler o adicional: ${error.message}`);
  const { data: linhas, error: erroLinhas } = await secreto
    .from("plano_adicionais")
    .select("plano_id, regional_id, preco_centavos")
    .eq("adicional_id", id)
    .order("plano_id")
    .order("regional_id");
  if (erroLinhas) throw new Error(`ler plano_adicionais: ${erroLinhas.message}`);
  return { preco_centavos: adicional.preco_centavos, linhas };
}

async function perfilNoBanco(secreto: ClienteSupabase, id: string): Promise<PerfilOriginal> {
  const { data, error } = await secreto.from("perfis").select("id, nome, whatsapp, base_id, papel, ativo").eq("id", id).single();
  if (error) throw new Error(`ler o perfil: ${error.message}`);
  return data;
}

async function conferirCadastroTemporario<T extends { id: string; nome: string }>(
  admin: Navegador,
  secreto: ClienteSupabase,
  recurso: Recurso,
  montar: (nome: string) => unknown,
): Promise<void> {
  const nome = `Teste da configuração ${rodada}`;
  const id = await criar(admin, recurso, montar(nome));
  verificar(`${recurso}: cria com id gerado do nome`, [
    ...(id === idDoNome(nome) ? [] : [`id ${id}, esperado ${idDoNome(nome)}`]),
    ...((await linhaNoBanco(secreto, recurso, id)) ? [] : ["não está no banco"]),
  ]);

  const repetido = await criar(admin, recurso, montar(nome));
  verificar(`${recurso}: mesmo nome ganha sufixo`, repetido === `${id}_2` ? [] : [`id ${repetido}`]);

  const novoNome = `${nome} editado`;
  verificar(
    `${recurso}: edita e o id não muda`,
    esperarStatus(await admin.pedir(caminho(recurso, id), { method: "PATCH", corpo: montar(novoNome) }), 200),
  );
  const depois = (await listar<T>(admin, recurso)).find((item) => item.id === id);
  verificar(`${recurso}: a lista mostra o nome novo`, depois?.nome === novoNome ? [] : ["nome não mudou"]);

  for (const alvo of [id, repetido]) {
    verificar(`${recurso}: exclui o temporário ${alvo}`, esperarStatus(await admin.pedir(caminho(recurso, alvo), { method: "DELETE" }), 200));
    if (!(await linhaNoBanco(secreto, recurso, alvo))) criados[recurso].delete(alvo);
  }
  verificar(`${recurso}: não sobrou nada no banco`, criados[recurso].size === 0 ? [] : [`sobrou ${[...criados[recurso]].join(", ")}`]);
}

async function conferirCadastros(admin: Navegador, secreto: ClienteSupabase, livre: string | null, regionalQualquer: string, adicionalQualquer: string) {
  console.log("\n1. Criar, editar e excluir um item temporário de cada tipo");
  await conferirCadastroTemporario<Regional>(admin, secreto, "regionais", (nome) => ({ nome, ufs: livre ? [livre] : [] }));
  await conferirCadastroTemporario<Base>(admin, secreto, "bases", (nome) => ({ nome, publico: "externo", regionais: [regionalQualquer] }));
  await conferirCadastroTemporario<Servico>(admin, secreto, "servicos", (nome) => ({ nome, tipo: "beneficio", descricao: "Teste" }));
  await conferirCadastroTemporario<Adicional>(admin, secreto, "adicionais", (nome) => ({
    nome,
    preco_centavos: 1234,
    conflita_com: [],
    aplicar_nos_planos: false,
  }));

  console.log("\n2. Conflito vale para os dois lados");
  const temporario = await criar(admin, "adicionais", {
    nome: `Conflito ${rodada}`,
    preco_centavos: 0,
    conflita_com: [adicionalQualquer],
    aplicar_nos_planos: false,
  });
  const lista = await listar<Adicional>(admin, "adicionais");
  const outro = lista.find((a) => a.id === adicionalQualquer);
  verificar("o outro adicional mostra o conflito com o novo", outro?.conflita_com.some((c) => c.id === temporario) ? [] : ["não mostrou"]);
  const { data: linhas } = await secreto
    .from("adicional_conflitos")
    .select("adicional_id")
    .or(`adicional_id.eq.${temporario},conflita_com_id.eq.${temporario}`);
  verificar("gravou uma linha só", linhas?.length === 1 ? [] : [`${linhas?.length ?? 0} linhas`]);
  await admin.pedir(caminho("adicionais", temporario), {
    method: "PATCH",
    corpo: { nome: `Conflito ${rodada}`, preco_centavos: 0, conflita_com: [], aplicar_nos_planos: false },
  });
  const semConflito = (await listar<Adicional>(admin, "adicionais")).find((a) => a.id === adicionalQualquer);
  verificar("tirar o conflito tira dos dois lados", semConflito?.conflita_com.some((c) => c.id === temporario) ? ["ainda aparece"] : []);
  verificar("exclui o adicional de teste", esperarStatus(await admin.pedir(caminho("adicionais", temporario), { method: "DELETE" }), 200));
  criados.adicionais.delete(temporario);
}

async function conferirEstadoRepetido(admin: Navegador, secreto: ClienteSupabase, ocupado: { uf: string; regional_id: string }) {
  console.log("\n3. Estado repetido é barrado (R1)");
  const resposta = await admin.pedir(caminho("regionais"), { method: "POST", corpo: { nome: `Repetida ${rodada}`, ufs: [ocupado.uf] } });
  verificar(`nova regional com ${ocupado.uf}: 409`, await esperarErroJson(resposta, 409, "estado_em_outra_regional"));
  const { data } = await secreto.from("regional_ufs").select("regional_id").eq("uf", ocupado.uf).single();
  verificar(`${ocupado.uf} continua na regional de antes`, data?.regional_id === ocupado.regional_id ? [] : ["mudou de regional"]);
  const { count } = await secreto.from("regionais").select("id", { count: "exact", head: true }).eq("id", idDoNome(`Repetida ${rodada}`));
  verificar("e a regional não foi criada", count === 0 ? [] : ["foi criada"]);
}

interface ItemEmUso {
  recurso: Recurso;
  id: string;
  segurado: string;
}

async function acharItensEmUso(secreto: ClienteSupabase): Promise<(ItemEmUso | string)[]> {
  const [perfis, baseRegionais, planoServicos, planoAdicionais] = await Promise.all([
    secreto.from("perfis").select("base_id").limit(1),
    secreto.from("base_regionais").select("regional_id").limit(1),
    secreto.from("plano_servicos").select("servico_id").limit(1),
    secreto.from("plano_adicionais").select("adicional_id").limit(1),
  ]);
  const achados: [Recurso, string, string | undefined, string | undefined][] = [
    ["bases", "perfis.base_id", perfis.data?.[0]?.base_id, perfis.error?.message],
    ["regionais", "base_regionais.regional_id", baseRegionais.data?.[0]?.regional_id, baseRegionais.error?.message],
    ["servicos", "plano_servicos.servico_id", planoServicos.data?.[0]?.servico_id, planoServicos.error?.message],
    ["adicionais", "plano_adicionais.adicional_id", planoAdicionais.data?.[0]?.adicional_id, planoAdicionais.error?.message],
  ];
  return achados.map(([recurso, segurado, id, erro]) => {
    if (erro) return `${recurso}: falhou ao ler ${segurado} (${erro})`;
    return id ? { recurso, id, segurado } : `${recurso}: nenhuma linha em ${segurado} segura um item`;
  });
}

async function conferirEmUso(admin: Navegador, secreto: ClienteSupabase) {
  console.log("\n4. Item da Liga em uso não é excluído (409)");
  for (const item of await acharItensEmUso(secreto)) {
    if (typeof item === "string") {
      verificar("achar um item em uso para testar", [`${item}. Não tentei excluir nada.`]);
      continue;
    }
    const resposta = await admin.pedir(caminho(item.recurso, item.id), { method: "DELETE" });
    const corpo = await lerJson(resposta.clone());
    verificar(`${item.recurso} ${item.id} (segurado por ${item.segurado}): 409 explicando onde está em uso`, [
      ...(await esperarErroJson(resposta, 409, "em_uso")),
      ...(String(campo(corpo, "mensagem") ?? "").includes("está em uso em") ? [] : ["mensagem sem o lugar"]),
    ]);
    verificar(`${item.recurso} ${item.id}: continua no banco`, (await linhaNoBanco(secreto, item.recurso, item.id)) ? [] : ["SUMIU"]);
  }
}

async function mensalidadeDoEscolhido(nav: Navegador, pedido: Record<string, unknown>): Promise<number> {
  const resultado = await json<ResultadoCotacao>(
    await nav.pedir("/api/cotacoes/calcular", { method: "POST", corpo: pedido }),
    200,
    "calcular o P07",
  );
  if (resultado.status !== "ok") throw new Error(`o P07 não deu ok hoje: ${resultado.status}`);
  const escolhido = resultado.planos.find((p) => p.selecionado);
  if (!escolhido) throw new Error("o P07 não trouxe o plano escolhido");
  return escolhido.mensalidade_final_centavos;
}

async function conferirPrecoNoCalculo(admin: Navegador, secreto: ClienteSupabase, regionalDoP07: string) {
  console.log("\n5. Mudar o preço do adicional muda o cálculo");
  const pedido = pedidoDoCaso("P07");
  const antes = await mensalidadeDoEscolhido(admin, pedido);
  const lista = await listar<Adicional>(admin, "adicionais");
  const adicional = lista.find((a) => a.id === ADICIONAL_DO_P07);
  if (!adicional || !originais.adicional) throw new Error(`adicional ${ADICIONAL_DO_P07} não encontrado`);

  const novo = originais.adicional.preco_centavos + AUMENTO_CENTAVOS;
  verificar(
    `muda o preço de ${adicional.nome} aplicando nos ${adicional.oferta.planos} planos`,
    esperarStatus(
      await admin.pedir(caminho("adicionais", adicional.id), {
        method: "PATCH",
        corpo: { nome: adicional.nome, preco_centavos: novo, conflita_com: adicional.conflita_com.map((c) => c.id), aplicar_nos_planos: true },
      }),
      200,
    ),
  );
  const linhas = (await precosDoAdicional(secreto, adicional.id)).linhas;
  verificar("todas as linhas de plano_adicionais ficaram com o preço novo", linhas.every((l) => l.preco_centavos === novo) ? [] : ["alguma não mudou"]);
  const depois = await mensalidadeDoEscolhido(admin, pedido);
  const linhaDoP07 = originais.adicional.linhas.find((l) => l.plano_id === pedido.plano && l.regional_id === regionalDoP07);
  if (!linhaDoP07) throw new Error("o adicional não está no plano do P07 nessa regional");
  const esperado = antes - linhaDoP07.preco_centavos + novo;
  verificar(
    `o cálculo do P07 mudou (antes ${antes}, depois ${depois})`,
    depois === esperado ? [] : [`esperado ${esperado}`],
  );
  await devolverPrecos(secreto);
  verificar("depois de devolver, o cálculo volta ao de antes", (await mensalidadeDoEscolhido(admin, pedido)) === antes ? [] : ["não voltou"]);
}

async function conferirUsuarios(admin: Navegador, secreto: ClienteSupabase, eu: UsuarioSessao) {
  console.log("\n6. Usuários");
  if (!originais.vendedor) throw new Error("faltou guardar o vendedor de teste");
  const base = originais.vendedor;
  const idVendedor = base.id;
  const corpo = {
    nome: `${base.nome} (teste ${rodada})`,
    whatsapp: "11988887777",
    base_id: base.base_id,
    papel: base.papel,
    ativo: base.ativo,
  };
  verificar("edita nome e WhatsApp do vendedor de teste", esperarStatus(await admin.pedir(caminho("usuarios", idVendedor), { method: "PATCH", corpo }), 200));
  const editado = await perfilNoBanco(secreto, idVendedor);
  verificar("o banco ficou com os dados novos", editado.nome === corpo.nome && editado.whatsapp === corpo.whatsapp ? [] : ["não mudou"]);
  const naLista = (await listar<UsuarioDaLista>(admin, "usuarios")).find((u) => u.id === idVendedor);
  verificar("a lista mostra o nome novo", naLista?.nome === corpo.nome ? [] : ["não mostrou"]);

  const meu = await perfilNoBanco(secreto, eu.id);
  const meuCorpo = { nome: meu.nome, whatsapp: meu.whatsapp.slice(-11), base_id: meu.base_id, papel: meu.papel, ativo: meu.ativo };
  verificar(
    "o admin não desativa a si mesmo (409)",
    await esperarErroJson(await admin.pedir(caminho("usuarios", eu.id), { method: "PATCH", corpo: { ...meuCorpo, ativo: false } }), 409, "proprio_acesso"),
  );
  verificar(
    "o admin não tira o próprio papel de admin (409)",
    await esperarErroJson(await admin.pedir(caminho("usuarios", eu.id), { method: "PATCH", corpo: { ...meuCorpo, papel: "vendedor" } }), 409, "proprio_acesso"),
  );
  const meuDepois = await perfilNoBanco(secreto, eu.id);
  verificar("e o perfil do admin não mudou", JSON.stringify(meuDepois) === JSON.stringify(meu) ? [] : ["mudou"]);
}

async function conferirAcesso(
  vendedor: Navegador,
  ids: { regional: string; base: string; servico: string; adicional: string; usuario: string },
  alvos: AlvosDosPrecos,
) {
  console.log("\n12. Vendedor recebe 403 e sem login 401, em todas as rotas");
  const anonimo = new Navegador();
  const corpoQualquer = { nome: `Não pode ${rodada}` };
  const pedidos: [string, string, unknown][] = [];
  for (const [recurso, id] of [
    ["regionais", ids.regional],
    ["bases", ids.base],
    ["servicos", ids.servico],
    ["adicionais", ids.adicional],
  ] as const) {
    pedidos.push(["GET", caminho(recurso), undefined], ["POST", caminho(recurso), corpoQualquer]);
    pedidos.push(["PATCH", caminho(recurso, id), corpoQualquer], ["DELETE", caminho(recurso, id), undefined]);
  }
  pedidos.push(["GET", caminho("usuarios"), undefined], ["PATCH", caminho("usuarios", ids.usuario), corpoQualquer]);
  for (const [metodo, rota] of rotasDosPrecos(alvos)) pedidos.push([metodo, rota, metodo === "GET" || metodo === "DELETE" ? undefined : corpoQualquer]);

  for (const [metodo, rota, corpo] of pedidos) {
    const doVendedor = await vendedor.pedir(rota, { method: metodo, corpo });
    const semLogin = await anonimo.pedir(rota, { method: metodo, corpo });
    verificar(`${metodo} ${rota}: vendedor 403, sem login 401`, [
      ...(await esperarErroJson(doVendedor, 403, "sem_permissao")),
      ...(await esperarErroJson(semLogin, 401, "nao_autenticado")),
    ]);
  }
}

async function devolverPrecos(secreto: ClienteSupabase): Promise<void> {
  const original = originais.adicional;
  if (!original) return;
  const { error } = await secreto.from("adicionais").update({ preco_centavos: original.preco_centavos }).eq("id", original.id);
  if (error) throw new Error(`devolver o preço do adicional: ${error.message}`);
  for (const linha of original.linhas) {
    const { error: erroLinha } = await secreto
      .from("plano_adicionais")
      .update({ preco_centavos: linha.preco_centavos })
      .eq("adicional_id", original.id)
      .eq("plano_id", linha.plano_id)
      .eq("regional_id", linha.regional_id);
    if (erroLinha) throw new Error(`devolver o preço em ${linha.plano_id}/${linha.regional_id}: ${erroLinha.message}`);
  }
}

async function devolverPrecosDaLiga(secreto: ClienteSupabase, alvos: AlvosDosPrecos | null): Promise<string[]> {
  const original = originais.precos;
  if (!original || !alvos) return [];
  const sobras: string[] = [];
  if (planosCriados.size > 0) {
    const { error } = await secreto.from("planos").delete().in("id", [...planosCriados]);
    if (error) sobras.push(`planos temporários: ${error.message}`);
    else planosCriados.clear();
  }
  verificar("apagou os planos temporários que sobraram, pelos ids", sobras);
  let diferencas: string[];
  try {
    await devolverRetrato(secreto, original);
    diferencas = diferencasDoRetrato(original, await lerRetrato(secreto, alvos));
  } catch (erro) {
    diferencas = [`não consegui devolver: ${erro instanceof Error ? erro.message : String(erro)}`];
  }
  verificar("faixa, mensalidades, tabela e composições iguais às originais", diferencas);
  return diferencas;
}

async function devolverAdicional(secreto: ClienteSupabase): Promise<string[]> {
  const original = originais.adicional;
  if (!original) return [];
  let problemas: string[];
  try {
    await devolverPrecos(secreto);
    const agora = await precosDoAdicional(secreto, original.id);
    const igual = JSON.stringify(agora) === JSON.stringify({ preco_centavos: original.preco_centavos, linhas: original.linhas });
    problemas = igual ? [] : [`preço de ${original.id}`];
  } catch (erro) {
    problemas = [`preço de ${original.id}: ${erro instanceof Error ? erro.message : String(erro)}`];
  }
  verificar(`preço de ${original.id} no cadastro e nas ${original.linhas.length} linhas de plano igual ao original`, problemas);
  return problemas;
}

function cuidarDaCopia(diferencas: string[]): void {
  const arquivo = originais.arquivo;
  if (!arquivo) return;
  if (diferencas.length === 0) {
    rmSync(arquivo, { force: true });
    console.log("  Tudo voltou ao original. Apaguei a cópia dos preços na pasta temporária.");
    return;
  }
  console.log("\n  ATENÇÃO: os preços da Liga não voltaram por completo.");
  console.log(`  Os valores originais estão em ${arquivo}`);
  console.log(`  Ficou diferente: ${diferencas.join("; ")}`);
}

async function limpar(secreto: ClienteSupabase, alvos: AlvosDosPrecos | null): Promise<void> {
  console.log("\n13. Limpeza e conferência dos valores originais");
  const diferencas = await devolverPrecosDaLiga(secreto, alvos);
  const problemas: string[] = [];
  for (const recurso of ["adicionais", "servicos", "bases", "regionais"] as const) {
    const ids = [...criados[recurso]];
    if (ids.length === 0) continue;
    const { error } = await secreto.from(recurso).delete().in("id", ids);
    if (error) problemas.push(`${recurso}: ${error.message}`);
  }
  verificar("apagou os itens temporários que sobraram, pelos ids", problemas);

  diferencas.push(...(await devolverAdicional(secreto)));
  cuidarDaCopia(diferencas);

  if (originais.vendedor) {
    const { id, ...dados } = originais.vendedor;
    const { error } = await secreto.from("perfis").update(dados).eq("id", id);
    const agora = error ? null : await perfilNoBanco(secreto, id);
    verificar(
      "dados do vendedor de teste iguais aos originais",
      error ? [error.message] : JSON.stringify(agora) === JSON.stringify(originais.vendedor) ? [] : ["diferente"],
    );
  }
}

executar(async () => {
  const credVendedor: Credenciais = { email: exigir("TESTE_VENDEDOR_EMAIL"), senha: exigir("TESTE_VENDEDOR_SENHA") };
  const credAdmin: Credenciais = { email: exigir("TESTE_ADMIN_EMAIL"), senha: exigir("TESTE_ADMIN_SENHA") };
  const secreto = criarClienteSecreto({ url: exigir("NEXT_PUBLIC_SUPABASE_URL"), chaveSecreta: exigir("SUPABASE_SECRET_KEY") });

  await exigirAppNoAr();
  console.log("Conferência da configuração (regionais, bases, serviços, adicionais, usuários, planos e tabelas de preços)");
  console.log("Cria itens temporários, devolve preços e dados do vendedor e apaga tudo no fim, mesmo se falhar ou com Ctrl+C.");

  const admin = new Navegador();
  const vendedor = new Navegador();
  if ((await entrar(admin, credAdmin)).status !== 200) throw new Error("Não consegui entrar como admin.");
  if ((await entrar(vendedor, credVendedor)).status !== 200) throw new Error("Não consegui entrar como vendedor.");

  let alvos: AlvosDosPrecos | null = null;
  let interrompido = false;
  process.on("SIGINT", () => {
    if (interrompido) {
      console.log("\n  Já estou devolvendo os valores originais. Espere terminar.");
      return;
    }
    interrompido = true;
    console.log("\n\nInterrompido. Paro no passo atual e devolvo os valores originais antes de sair...");
    admin.bloquear();
    vendedor.bloquear();
  });

  try {
    const eu = await json<UsuarioSessao>(await admin.pedir("/api/sessao"), 200, "sessão do admin");
    const idVendedor = (await json<UsuarioSessao>(await vendedor.pedir("/api/sessao"), 200, "sessão do vendedor")).id;
    originais.vendedor = await perfilNoBanco(secreto, idVendedor);
    originais.adicional = { id: ADICIONAL_DO_P07, ...(await precosDoAdicional(secreto, ADICIONAL_DO_P07)) };
    alvos = await acharAlvos(admin, secreto);
    originais.precos = await lerRetrato(secreto, alvos);
    originais.arquivo = guardarNoDisco({ adicional: originais.adicional, precos: originais.precos });
    console.log(`  Guardados antes de qualquer mudança: o vendedor de teste, ${originais.adicional.linhas.length} linhas de preço de ${ADICIONAL_DO_P07},`);
    console.log(`  a faixa ${alvos.faixaId} com ${originais.precos.mensalidades.length} mensalidades, a tabela ${alvos.tabelaId} e ${originais.precos.composicoes.length} composições de ${alvos.planoDoP07}.`);
    console.log(`  Cópia dos preços originais, fora do repositório: ${originais.arquivo}`);
    const { data: ocupados, error } = await secreto.from("regional_ufs").select("uf, regional_id").order("uf");
    if (error) throw new Error(`ler regional_ufs: ${error.message}`);
    const livre = Object.keys(NOMES_DOS_ESTADOS).find((uf) => !ocupados.some((o) => o.uf === uf)) ?? null;
    if (!livre) console.log("  (todos os estados já têm regional: a regional temporária fica sem estado)");
    const regionais = await listar<Regional>(admin, "regionais");
    const adicionais = await listar<Adicional>(admin, "adicionais");
    const bases = await listar<Base>(admin, "bases");
    const servicos = await listar<Servico>(admin, "servicos");
    if (!regionais[0] || !adicionais[0] || !bases[0] || !servicos[0] || !ocupados[0]) throw new Error("Faltam dados da Liga no banco.");

    await conferirCadastros(admin, secreto, livre, regionais[0].id, adicionais[0].id);
    await conferirEstadoRepetido(admin, secreto, ocupados[0]);
    await conferirEmUso(admin, secreto);
    const ufDoP07 = String(pedidoDoCaso("P07").uf);
    const regionalDoP07 = ocupados.find((o) => o.uf === ufDoP07)?.regional_id;
    if (!regionalDoP07) throw new Error(`${ufDoP07} sem regional`);
    await conferirPrecoNoCalculo(admin, secreto, regionalDoP07);
    await conferirUsuarios(admin, secreto, eu);
    const contexto = { admin, secreto, rodada, alvos, retrato: originais.precos, planosCriados };
    await conferirFaixa(contexto);
    await conferirTabela(contexto);
    await conferirComposicao(contexto);
    await conferirPlanoTemporario(contexto);
    await conferirPlanoEmUso(contexto);
    await conferirAcesso(vendedor, {
      regional: regionais[0].id,
      base: bases[0].id,
      servico: servicos[0].id,
      adicional: adicionais[0].id,
      usuario: eu.id,
    }, alvos);
  } finally {
    await limpar(secreto, alvos);
    admin.liberar();
    vendedor.liberar();
    await admin.pedir("/api/sessao", { method: "DELETE" });
    await vendedor.pedir("/api/sessao", { method: "DELETE" });
  }

  encerrar();
});
