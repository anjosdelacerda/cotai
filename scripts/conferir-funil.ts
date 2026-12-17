/*
 * Prova o funil, a lista de cotações e o Início com o app rodando (npm run funil:conferir).
 * Endereço: ACESSO_URL (padrão http://localhost:3000). Usuários: variáveis TESTE_.
 * Cria negociações de teste (nunca cotação) e, no fim, apaga só os ids que criou nesta rodada,
 * com a chave secreta, mesmo se algo falhar. Não imprime e-mail, senha, cookie, token nem chave.
 */
import { randomUUID } from "node:crypto";
import { planoEscolhidoNoRetrato } from "@/features/cotacoes/resumo";
import type { CotacaoNaLista } from "@/features/cotacoes/types";
import { ETAPAS, ETAPAS_ABERTAS, type EtapaMudada, type NegociacaoNoFunil } from "@/features/funil/types";
import { periodosEmSaoPaulo } from "@/features/inicio/periodos";
import { QUANTAS_RECENTES, type ResumoInicio } from "@/features/inicio/types";
import type { UsuarioSessao } from "@/features/auth/types";
import {
  ROTULO_DA_ETAPA,
  type DadosNegociacao,
  type EtapaFunil,
  type NegociacaoCriada,
  type Opcoes,
} from "@/features/negociacoes/types";
import { criarClienteSecreto, type ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { buscarTodas } from "@/server/supabase/paginar";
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

/** O que esta rodada criou. A limpeza apaga só estes ids, nunca por nome. */
const criados = { negociacoes: new Set<string>(), clientes: new Set<string>() };

async function json<T>(resposta: Response, status: number, onde: string): Promise<T> {
  if (resposta.status !== status) {
    const corpo = await lerJson(resposta);
    throw new Error(`${onde}: status ${resposta.status} (${String(campo(corpo, "mensagem") ?? "")})`);
  }
  return (await resposta.json()) as T;
}

/** Cria uma negociação de teste pela API e anota o id dela e o do cliente. */
async function criarNegociacao(nav: Navegador, secreto: ClienteSupabase, quem: string): Promise<string> {
  const opcoes = await json<Opcoes>(await nav.pedir("/api/opcoes"), 200, "opções");
  const base = opcoes.bases.find((b) => b.id === opcoes.base_do_usuario);
  const uf = base?.regionais[0]?.ufs[0] ?? null;
  const dados: DadosNegociacao = {
    base: opcoes.base_do_usuario,
    // Nome único por rodada: o cliente é sempre novo, nunca um que já existia.
    cliente: { nome: `Teste do funil (${quem}) ${randomUUID().slice(0, 8)}`, celular: "11988887777", email: null },
    veiculo: {
      tipo: "carro",
      marca: "Renault",
      modelo: "Clio Authentique Hi-Flex 1.0 16V 5p",
      ano_modelo: 2010,
      valor_fipe_centavos: 2_580_150,
      uf,
      placa: null,
    },
  };
  const { id } = await json<NegociacaoCriada>(
    await nav.pedir("/api/negociacoes", { method: "POST", corpo: dados }),
    201,
    `criar negociação (${quem})`,
  );
  criados.negociacoes.add(id);

  const { data, error } = await secreto.from("negociacoes").select("cliente_id").eq("id", id).single();
  if (error) throw new Error(`ler o cliente da negociação: ${error.message}`);
  criados.clientes.add(data.cliente_id);
  return id;
}

async function lerEtapaNoBanco(secreto: ClienteSupabase, id: string): Promise<{ etapa: EtapaFunil; etapa_mudou_em: string }> {
  const { data, error } = await secreto.from("negociacoes").select("etapa, etapa_mudou_em").eq("id", id).single();
  if (error) throw new Error(`ler a etapa no banco: ${error.message}`);
  return data;
}

const mover = (nav: Navegador, id: string, etapa: string) =>
  nav.pedir(`/api/negociacoes/${id}/etapa`, { method: "PATCH", corpo: { etapa } });

// ---------- 1. Pelas 5 etapas e de volta ----------

async function conferirEtapas(vendedor: Navegador, secreto: ClienteSupabase, id: string): Promise<void> {
  console.log("\n1. Pelas 5 etapas e de volta (vendedor)");
  let anterior = await lerEtapaNoBanco(secreto, id);
  verificar("a negociação nasce em Novo lead", anterior.etapa === "novo_lead" ? [] : [`nasceu em ${anterior.etapa}`]);

  const caminho: EtapaFunil[] = [...ETAPAS.slice(1), ...[...ETAPAS].reverse().slice(1)];
  for (const etapa of caminho) {
    const resposta = await mover(vendedor, id, etapa);
    const problemas = esperarStatus(resposta, 200);
    if (problemas.length === 0) {
      const mudada = (await resposta.json()) as EtapaMudada;
      const noBanco = await lerEtapaNoBanco(secreto, id);
      if (mudada.etapa !== etapa) problemas.push(`a API devolveu ${mudada.etapa}`);
      if (noBanco.etapa !== etapa) problemas.push(`no banco ficou ${noBanco.etapa}`);
      if (new Date(noBanco.etapa_mudou_em).getTime() <= new Date(anterior.etapa_mudou_em).getTime()) {
        problemas.push("etapa_mudou_em não andou");
      }
      if (mudada.etapa_mudou_em !== noBanco.etapa_mudou_em) problemas.push("a API e o banco têm horas diferentes");
      anterior = noBanco;
    }
    verificar(`para ${ROTULO_DA_ETAPA[etapa]}: muda e etapa_mudou_em anda`, problemas);
  }
}

// ---------- 2. Entradas recusadas ----------

async function conferirRecusas(vendedor: Navegador, secreto: ClienteSupabase, id: string): Promise<void> {
  console.log("\n2. Entradas recusadas");
  const antes = await lerEtapaNoBanco(secreto, id);

  const inventada = await mover(vendedor, id, "ganha");
  const corpo = await lerJson(inventada.clone());
  verificar("etapa inventada: 400 com mensagem", [
    ...(await esperarErroJson(inventada, 400, "entrada_invalida")),
    ...(String(campo(corpo, "mensagem") ?? "").includes("Novo lead") ? [] : ["a mensagem não lista as etapas"]),
  ]);
  verificar("campo a mais junto com a etapa: 400", await esperarErroJson(
    await vendedor.pedir(`/api/negociacoes/${id}/etapa`, { method: "PATCH", corpo: { etapa: "venda", etapa_mudou_em: "2020-01-01" } }),
    400,
    "entrada_invalida",
  ));
  const depois = await lerEtapaNoBanco(secreto, id);
  verificar(
    "nada mudou no banco",
    depois.etapa === antes.etapa && depois.etapa_mudou_em === antes.etapa_mudou_em ? [] : ["a etapa mudou"],
  );

  const anonimo = new Navegador();
  for (const [descricao, resposta] of [
    ["GET /api/negociacoes", await anonimo.pedir("/api/negociacoes")],
    ["PATCH etapa", await mover(anonimo, id, "venda")],
    ["GET /api/cotacoes", await anonimo.pedir("/api/cotacoes")],
    ["GET /api/inicio", await anonimo.pedir("/api/inicio")],
  ] as const) {
    verificar(`sem login, ${descricao}: 401`, await esperarErroJson(resposta, 401, "nao_autenticado"));
  }
}

// ---------- 3. Listas e números batem com o banco ----------

interface Pessoa {
  nome: string;
  nav: Navegador;
  /** null = admin, vê todas. */
  vendedorId: string | null;
}

async function contarNoBanco(
  secreto: ClienteSupabase,
  vendedorId: string | null,
  filtro: (consulta: ReturnType<typeof consultaDeContagem>) => ReturnType<typeof consultaDeContagem>,
): Promise<number> {
  const consulta = consultaDeContagem(secreto);
  const { count, error } = await filtro(vendedorId ? consulta.eq("vendedor_id", vendedorId) : consulta);
  if (error) throw new Error(`contar no banco: ${error.message}`);
  return count ?? 0;
}

function consultaDeContagem(secreto: ClienteSupabase) {
  return secreto.from("negociacoes").select("id", { count: "exact", head: true });
}

async function conferirNumeros(pessoa: Pessoa, secreto: ClienteSupabase): Promise<void> {
  const { nome, nav, vendedorId } = pessoa;

  // Funil: total e cada etapa.
  const lista = await json<NegociacaoNoFunil[]>(await nav.pedir("/api/negociacoes"), 200, "listar negociações");
  const totalNoBanco = await contarNoBanco(secreto, vendedorId, (c) => c);
  verificar(`${nome}: o funil tem o total do banco (${totalNoBanco})`, lista.length === totalNoBanco ? [] : [`a API trouxe ${lista.length}`]);
  const porEtapa: string[] = [];
  for (const etapa of ETAPAS) {
    const naApi = lista.filter((n) => n.etapa === etapa).length;
    const noBanco = await contarNoBanco(secreto, vendedorId, (c) => c.eq("etapa", etapa));
    if (naApi !== noBanco) porEtapa.push(`${etapa}: API ${naApi}, banco ${noBanco}`);
  }
  verificar(`${nome}: cada etapa bate com o banco`, porEtapa);
  if (vendedorId) {
    const deOutro = lista.filter((n) => n.vendedor.id !== vendedorId);
    verificar(`${nome}: só negociações dele`, deOutro.length === 0 ? [] : [`${deOutro.length} de outro vendedor`]);
  }

  // Cotações: total, cada situação e a mensalidade final do plano escolhido.
  const cotacoes = await json<CotacaoNaLista[]>(await nav.pedir("/api/cotacoes"), 200, "listar cotações");
  const doBanco = await buscarTodas("cotacoes", (de, ate) => {
    const consulta = secreto
      .from("cotacoes")
      .select("id, numero, status, plano_escolhido, planos:retrato->planos, negociacoes!inner(vendedor_id)")
      .order("numero", { ascending: false })
      .range(de, ate);
    return vendedorId ? consulta.eq("negociacoes.vendedor_id", vendedorId) : consulta;
  });
  const problemasCotacoes: string[] = [];
  if (cotacoes.length !== doBanco.length) problemasCotacoes.push(`API ${cotacoes.length}, banco ${doBanco.length}`);
  for (const status of ["ok", "fora_da_tabela"] as const) {
    const naApi = cotacoes.filter((c) => c.status === status).length;
    const noBanco = doBanco.filter((c) => c.status === status).length;
    if (naApi !== noBanco) problemasCotacoes.push(`${status}: API ${naApi}, banco ${noBanco}`);
  }
  verificar(`${nome}: cotações no total e por situação batem com o banco (${doBanco.length})`, problemasCotacoes);

  const ordem = cotacoes.every((c, i) => i === 0 || cotacoes[i - 1].numero > c.numero);
  verificar(`${nome}: cotações das mais recentes para as mais antigas`, ordem ? [] : ["fora de ordem"]);

  const mensalidades: string[] = [];
  for (const linha of doBanco) {
    const esperado = planoEscolhidoNoRetrato(linha.planos, linha.plano_escolhido);
    const naApi = cotacoes.find((c) => c.id === linha.id)?.plano ?? null;
    if (JSON.stringify(naApi) !== JSON.stringify(esperado)) mensalidades.push(`cotação ${linha.numero}`);
  }
  verificar(`${nome}: mensalidade é a final do plano escolhido, igual ao retrato`, mensalidades);
  verificar(
    `${nome}: a lista não traz o retrato inteiro`,
    cotacoes.some((c) => "retrato" in c) || lista.some((n) => "retrato" in n) ? ["veio retrato"] : [],
  );

  // Início: contado no banco, com hoje e mês de São Paulo.
  const inicio = await json<ResumoInicio>(await nav.pedir("/api/inicio"), 200, "início");
  const { hoje, mes } = periodosEmSaoPaulo(new Date());
  const esperado = {
    total_negociacoes: totalNoBanco,
    abertas: await contarNoBanco(secreto, vendedorId, (c) => c.in("etapa", [...ETAPAS_ABERTAS])),
    propostas_hoje: await contarNoBanco(secreto, vendedorId, (c) =>
      c.gte("proposta_enviada_em", hoje.de).lt("proposta_enviada_em", hoje.ate),
    ),
    vendas_hoje: await contarNoBanco(secreto, vendedorId, (c) =>
      c.eq("etapa", "venda").gte("etapa_mudou_em", hoje.de).lt("etapa_mudou_em", hoje.ate),
    ),
    vendas_mes: await contarNoBanco(secreto, vendedorId, (c) =>
      c.eq("etapa", "venda").gte("etapa_mudou_em", mes.de).lt("etapa_mudou_em", mes.ate),
    ),
  };
  const numeros = Object.entries(esperado)
    .filter(([chave, valor]) => inicio[chave as keyof typeof esperado] !== valor)
    .map(([chave, valor]) => `${chave}: API ${inicio[chave as keyof typeof esperado]}, banco ${valor}`);
  verificar(
    `${nome}: números do Início batem com o banco (abertas ${esperado.abertas}, vendas hoje ${esperado.vendas_hoje}, no mês ${esperado.vendas_mes}, propostas hoje ${esperado.propostas_hoje})`,
    numeros,
  );
  verificar(`${nome}: há pelo menos 1 venda hoje (a de teste)`, esperado.vendas_hoje >= 1 ? [] : ["nenhuma"]);
  verificar(`${nome}: "Continue de onde parou" tem até ${QUANTAS_RECENTES}, todas abertas`, [
    ...(inicio.recentes.length <= QUANTAS_RECENTES ? [] : [`${inicio.recentes.length} itens`]),
    ...(inicio.recentes.length === Math.min(QUANTAS_RECENTES, esperado.abertas) ? [] : ["faltou negociação aberta"]),
    ...inicio.recentes.filter((n) => !ETAPAS_ABERTAS.includes(n.etapa)).map((n) => `${n.etapa} não é aberta`),
  ]);
}

// ---------- 4. Quem vê o quê ----------

async function conferirAcesso(
  vendedor: Navegador,
  admin: Navegador,
  secreto: ClienteSupabase,
  daVendedora: string,
): Promise<void> {
  console.log("\n4. Quem vê o quê");
  const listaAdmin = await json<NegociacaoNoFunil[]>(await admin.pedir("/api/negociacoes"), 200, "listar (admin)");
  verificar("o admin vê a negociação do vendedor no funil", listaAdmin.some((n) => n.id === daVendedora) ? [] : ["não apareceu"]);
  verificar("o admin abre a negociação do vendedor", esperarStatus(await admin.pedir(`/api/negociacoes/${daVendedora}`), 200));

  const doAdmin = await criarNegociacao(admin, secreto, "admin");
  const listaVendedor = await json<NegociacaoNoFunil[]>(await vendedor.pedir("/api/negociacoes"), 200, "listar (vendedor)");
  verificar("a negociação do admin não aparece para o vendedor", listaVendedor.some((n) => n.id === doAdmin) ? ["apareceu"] : []);
  verificar(
    "o vendedor não abre a negociação do admin (404)",
    await esperarErroJson(await vendedor.pedir(`/api/negociacoes/${doAdmin}`), 404, "nao_encontrado"),
  );
  const antes = await lerEtapaNoBanco(secreto, doAdmin);
  verificar(
    "o vendedor não move a negociação do admin (404)",
    await esperarErroJson(await mover(vendedor, doAdmin, "venda"), 404, "nao_encontrado"),
  );
  const depois = await lerEtapaNoBanco(secreto, doAdmin);
  verificar("e ela continua na mesma etapa", depois.etapa === antes.etapa ? [] : [`foi para ${depois.etapa}`]);
  verificar("id que não existe: 404", await esperarErroJson(await mover(vendedor, randomUUID(), "venda"), 404, "nao_encontrado"));
}

// ---------- Limpeza ----------

async function limpar(secreto: ClienteSupabase): Promise<void> {
  console.log("\n5. Limpeza");
  const negociacoes = [...criados.negociacoes];
  const clientes = [...criados.clientes];

  const { count: cotacoes, error: erroCotacoes } = await secreto
    .from("cotacoes")
    .select("id", { count: "exact", head: true })
    .in("negociacao_id", negociacoes.length > 0 ? negociacoes : [randomUUID()]);
  verificar("nenhuma cotação foi gerada", erroCotacoes ? [erroCotacoes.message] : cotacoes === 0 ? [] : [`${cotacoes} cotação(ões)`]);

  const problemas: string[] = [];
  if (negociacoes.length > 0) {
    const { data, error } = await secreto.from("negociacoes").delete().in("id", negociacoes).select("id");
    if (error) problemas.push(`negociações: ${error.message}`);
    else if (data.length !== negociacoes.length) problemas.push(`apagou ${data.length} de ${negociacoes.length} negociações`);
  }
  if (clientes.length > 0) {
    const { data, error } = await secreto.from("clientes").delete().in("id", clientes).select("id");
    if (error) problemas.push(`clientes: ${error.message}`);
    else if (data.length !== clientes.length) problemas.push(`apagou ${data.length} de ${clientes.length} clientes`);
  }
  verificar(
    `apagou só o que criou nesta rodada (${negociacoes.length} negociações, ${clientes.length} clientes), pelos ids`,
    problemas,
  );
}

executar(async () => {
  const credVendedor: Credenciais = { email: exigir("TESTE_VENDEDOR_EMAIL"), senha: exigir("TESTE_VENDEDOR_SENHA") };
  const credAdmin: Credenciais = { email: exigir("TESTE_ADMIN_EMAIL"), senha: exigir("TESTE_ADMIN_SENHA") };
  const secreto = criarClienteSecreto({
    url: exigir("NEXT_PUBLIC_SUPABASE_URL"),
    chaveSecreta: exigir("SUPABASE_SECRET_KEY"),
  });

  await exigirAppNoAr();
  console.log("Conferência do funil, das cotações e do Início");
  console.log("Cria negociações de teste (sem cotação) e apaga no fim só os ids que criou.");

  const vendedor = new Navegador();
  const admin = new Navegador();
  if ((await entrar(admin, credAdmin)).status !== 200) throw new Error("Não consegui entrar como admin.");
  if ((await entrar(vendedor, credVendedor)).status !== 200) throw new Error("Não consegui entrar como vendedor.");

  try {
    const eu = await json<UsuarioSessao>(await vendedor.pedir("/api/sessao"), 200, "sessão do vendedor");
    const id = await criarNegociacao(vendedor, secreto, "vendedor");

    await conferirEtapas(vendedor, secreto, id);
    await conferirRecusas(vendedor, secreto, id);

    console.log("\n3. Listas e números batem com uma contagem direta no banco");
    // Deixa a de teste em Venda, para "vendas de hoje" ter pelo menos uma.
    verificar("move a de teste para Venda", esperarStatus(await mover(vendedor, id, "venda"), 200));
    await conferirNumeros({ nome: "vendedor", nav: vendedor, vendedorId: eu.id }, secreto);
    await conferirNumeros({ nome: "admin", nav: admin, vendedorId: null }, secreto);

    await conferirAcesso(vendedor, admin, secreto, id);
  } finally {
    await limpar(secreto);
    await admin.pedir("/api/sessao", { method: "DELETE" });
    await vendedor.pedir("/api/sessao", { method: "DELETE" });
  }

  encerrar();
});
