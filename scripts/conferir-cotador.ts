/*
 * Prova o cotador com o app rodando (npm run cotador:conferir).
 * Endereço: ACESSO_URL (padrão http://localhost:3000). Usuários: variáveis TESTE_.
 * Grava 1 negociação e 2 cotações de teste por execução (cotação gravada não pode ser apagada).
 * Não imprime e-mail, senha, cookie nem token.
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { cotar } from "@/domain/cotacao/cotar";
import { dataEmSaoPaulo, somarDias } from "@/domain/cotacao/datas";
import { diferencasCompletas, divergencias } from "@/domain/cotacao/testes/conferir";
import { casosContraprova, conferirContraprova } from "@/domain/cotacao/testes/contraprova.casos";
import { catalogoReal, dados } from "@/domain/cotacao/testes/dadosReais";
import type { EntradaCotacao, ResultadoCotacao } from "@/domain/cotacao/tipos";
import { planoParaExibir } from "@/features/cotacoes/retrato";
import type { CotacaoGravada, PedidoCalculo, RespostaSimulacao } from "@/features/cotacoes/types";
import type { Negociacao } from "@/features/negociacoes/types";
import type { Database } from "@/types/database.types";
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

const NOME_DO_CLIENTE = "Cliente de Teste (conferência)";
const CELULAR_DO_CLIENTE = "11999990000";

/** Ida e volta pelo JSON: tira os campos undefined, como a API faz. */
const comoJson = <T>(valor: T): T => JSON.parse(JSON.stringify(valor)) as T;

async function json<T>(resposta: Response, status: number, onde: string): Promise<T> {
  if (resposta.status !== status) {
    const corpo = await lerJson(resposta);
    throw new Error(`${onde}: status ${resposta.status} (${String(campo(corpo, "mensagem") ?? "")})`);
  }
  return (await resposta.json()) as T;
}

// ---------- 1. Simulação (admin): casos de conferência e contraprova ----------

async function conferirSimulacao(admin: Navegador): Promise<void> {
  // A simulação devolve { resultado, nomes }: aqui se confere o resultado do cálculo.
  const simular = async (entrada: EntradaCotacao): Promise<ResultadoCotacao> =>
    (
      await json<RespostaSimulacao>(
        await admin.pedir("/api/cotacoes/simular", { method: "POST", corpo: entrada }),
        200,
        "simular",
      )
    ).resultado;

  console.log("\n1. Simulação como admin, com o banco: casos de conferência");
  for (const caso of dados.casos_de_conferencia.casos) {
    try {
      const daApi = await simular(caso.entrada);
      const local = comoJson(cotar(caso.entrada, catalogoReal));
      verificar(`${caso.id} — ${caso.titulo}`, [
        ...divergencias(daApi, caso.esperado),
        ...diferencasCompletas(daApi, local).map((d) => `API x dados.json: ${d}`),
      ]);
    } catch (erro) {
      verificar(`${caso.id} — ${caso.titulo}`, [String(erro)]);
    }
  }

  console.log("\n1. Simulação como admin, com o banco: contraprova");
  for (const caso of casosContraprova) {
    try {
      verificar(caso.nome, await conferirContraprova(caso, simular));
    } catch (erro) {
      verificar(caso.nome, [String(erro)]);
    }
  }
}

// ---------- 2. Vendedor: o que o navegador não pode decidir ----------

const PEDIDO_CLIO: PedidoCalculo = {
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro",
  marca: "Renault",
  modelo: "Clio Authentique Hi-Flex 1.0 16V 5p",
  ano_modelo: 2006,
  valor_fipe_centavos: 2580150,
  plano: "essencial",
  adicionais: { essencial: ["vidros_75"] },
  adesoes: { essencial: 0 },
  cupom_pct: 15,
};

async function conferirLimitesDoVendedor(vendedor: Navegador): Promise<ResultadoCotacao> {
  console.log("\n2. Vendedor");
  verificar(
    "simular responde 403",
    await esperarErroJson(
      await vendedor.pedir("/api/cotacoes/simular", { method: "POST", corpo: { ...PEDIDO_CLIO, data: "2026-09-25" } }),
      403,
      "sem_permissao",
    ),
  );
  verificar(
    "calcular recusa data enviada pelo navegador (400)",
    await esperarErroJson(
      await vendedor.pedir("/api/cotacoes/calcular", { method: "POST", corpo: { ...PEDIDO_CLIO, data: "2026-09-25" } }),
      400,
      "entrada_invalida",
    ),
  );

  const limpo = await json<ResultadoCotacao>(
    await vendedor.pedir("/api/cotacoes/calcular", { method: "POST", corpo: PEDIDO_CLIO }),
    200,
    "calcular",
  );
  const comPrecos = await json<ResultadoCotacao>(
    await vendedor.pedir("/api/cotacoes/calcular", {
      method: "POST",
      corpo: {
        ...PEDIDO_CLIO,
        mensalidade_final_centavos: 1,
        mensalidade_original_centavos: 1,
        adesao_original_centavos: 1,
        regional: "norte",
        tabela: "norte-2026-09-30",
        planos: [{ plano: "essencial", mensalidade_final_centavos: 1 }],
      },
    }),
    200,
    "calcular com preços",
  );
  verificar("mandar preço, regional ou tabela junto não muda o resultado", diferencasCompletas(comPrecos, limpo));

  const hoje = dataEmSaoPaulo(new Date());
  const local = comoJson(cotar({ ...PEDIDO_CLIO, data: hoje }, catalogoReal));
  verificar("calcular usa a data de hoje em São Paulo e bate com o cálculo local", [
    ...(limpo.status === "ok" && limpo.data === hoje ? [] : [`data ${limpo.status === "ok" ? limpo.data : limpo.status}`]),
    ...diferencasCompletas(limpo, local),
  ]);
  return limpo;
}

// ---------- 3. Fluxo completo ----------

interface Gerada {
  id: string;
  numero: number;
}

async function conferirFluxo(vendedor: Navegador, admin: Navegador, calculo: ResultadoCotacao): Promise<string> {
  console.log("\n3. Fluxo completo (vendedor)");
  const hoje = dataEmSaoPaulo(new Date());

  const criada = await vendedor.pedir("/api/negociacoes", {
    method: "POST",
    corpo: {
      base: "ligados-internos",
      cliente: { nome: NOME_DO_CLIENTE, celular: "(11) 99999-0000", email: null },
      veiculo: {
        tipo: "carro",
        marca: PEDIDO_CLIO.marca,
        modelo: PEDIDO_CLIO.modelo,
        ano_modelo: PEDIDO_CLIO.ano_modelo,
        valor_fipe_centavos: PEDIDO_CLIO.valor_fipe_centavos,
        uf: "sp",
        placa: "tst-1a23",
      },
    },
  });
  const { id: negociacaoId } = await json<{ id: string }>(criada, 201, "criar negociação");
  verificar("cria a negociação (201)", []);

  const negociacao = await json<Negociacao>(await vendedor.pedir(`/api/negociacoes/${negociacaoId}`), 200, "ler negociação");
  verificar("negociação em novo_lead, com celular só em dígitos, estado e placa normalizados", [
    ...(negociacao.etapa === "novo_lead" ? [] : [`etapa ${negociacao.etapa}`]),
    ...(negociacao.cliente.celular === CELULAR_DO_CLIENTE ? [] : ["celular gravado diferente"]),
    ...(negociacao.veiculo.uf === "SP" ? [] : [`uf ${negociacao.veiculo.uf}`]),
    ...(negociacao.veiculo.placa === "TST1A23" ? [] : [`placa ${negociacao.veiculo.placa}`]),
    ...(negociacao.cotacoes.length === 0 ? [] : ["já tem cotação"]),
  ]);

  verificar(
    "id inexistente e id inválido respondem 404",
    [
      ...(await esperarErroJson(await vendedor.pedir(`/api/negociacoes/${randomUUID()}`), 404, "nao_encontrado")),
      ...(await esperarErroJson(await vendedor.pedir("/api/negociacoes/nao-e-um-id"), 404, "nao_encontrado")),
    ],
  );
  verificar(
    "o admin enxerga a negociação do vendedor",
    esperarStatus(await admin.pedir(`/api/negociacoes/${negociacaoId}`), 200),
  );

  // Erro do domínio não grava nada.
  verificar(
    "plano que não existe: 422 com a mensagem do domínio e nada gravado",
    [
      ...(await esperarErroJson(
        await vendedor.pedir("/api/cotacoes", { method: "POST", corpo: { negociacao_id: negociacaoId, plano: "nao-existe" } }),
        422,
        "plano_indisponivel",
      )),
      ...((await json<Negociacao>(await vendedor.pedir(`/api/negociacoes/${negociacaoId}`), 200, "ler")).cotacoes.length === 0
        ? []
        : ["gravou cotação"]),
    ],
  );

  // Cotação 1: adicional, cupom e adesão zero. Preço mandado junto é ignorado.
  const ajustes = {
    plano: PEDIDO_CLIO.plano,
    adicionais: PEDIDO_CLIO.adicionais,
    adesoes: PEDIDO_CLIO.adesoes,
    cupom_pct: PEDIDO_CLIO.cupom_pct,
  };
  const primeira = await json<Gerada>(
    await vendedor.pedir("/api/cotacoes", {
      method: "POST",
      corpo: { negociacao_id: negociacaoId, ...ajustes, mensalidade_final_centavos: 1, valor_fipe_centavos: 1 },
    }),
    201,
    "gerar cotação",
  );
  verificar(`gera a cotação com adicional, cupom 15% e adesão zero (nº ${primeira.numero})`, []);

  const gravada = await json<CotacaoGravada>(await vendedor.pedir(`/api/cotacoes/${primeira.id}`), 200, "ler cotação");
  const r = gravada.retrato;
  const problemasDoRetrato: string[] = [];
  if (r.versao !== 1) problemasDoRetrato.push("versao diferente de 1");
  if (r.status !== "ok" || calculo.status !== "ok") problemasDoRetrato.push(`status ${r.status}`);
  else {
    problemasDoRetrato.push(
      ...diferencasCompletas(r.planos, calculo.planos.map(planoParaExibir), "planos"),
      ...divergencias(r, {
        data_cotacao: hoje,
        valida_ate: somarDias(hoje, 7),
        cupom_pct: 15,
        adesao_final_centavos: 0,
        adesao_original_centavos: calculo.adesao_original_centavos,
        plano_escolhido: { id: "essencial" },
        participacao: calculo.participacao,
        cobra_rastreador: calculo.cobra_rastreador,
        faixa: { fipe_de_centavos: calculo.faixa[0], fipe_ate_centavos: calculo.faixa[1] },
        regional: { id: calculo.regional, nome: calculo.regional_nome },
        tabela: { id: calculo.tabela, nome: calculo.tabela_nome },
        categoria: { id: calculo.categoria, nome: calculo.categoria_nome },
        cliente: { nome: NOME_DO_CLIENTE, celular: CELULAR_DO_CLIENTE, email: null },
        veiculo: { tipo: "carro", tipo_nome: "Carro", valor_fipe_centavos: 2580150, placa: "TST1A23" },
        estado: { uf: "SP", nome: "São Paulo" },
        base: { id: "ligados-internos" },
      }),
    );
    if (!r.cotado_por.nome) problemasDoRetrato.push("sem o nome de quem cotou");
    if (!r.base.nome || r.base.nome === r.base.id) problemasDoRetrato.push("sem o nome da base");
    if (r.planos.some((p) => p.servicos.length === 0 || p.servicos.some((s) => typeof s !== "string"))) {
      problemasDoRetrato.push("serviço sem texto");
    }
    const vidros = r.planos.find((p) => p.id === "essencial")?.adicionais.find((a) => a.id === "vidros_75");
    if (!vidros?.marcado || !vidros.nome) problemasDoRetrato.push("adicional marcado sem nome ou sem marca");
  }
  const textoDoRetrato = JSON.stringify(r);
  const whatsapp = exigir("TESTE_WHATSAPP").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "");
  if (/whatsapp/i.test(textoDoRetrato) || textoDoRetrato.includes(whatsapp)) {
    problemasDoRetrato.push("o retrato traz o WhatsApp do vendedor");
  }
  verificar("retrato completo (R26): textos, planos iguais ao cálculo, validade de 7 dias, sem WhatsApp", problemasDoRetrato);
  verificar("a coluna número e as colunas batem com o retrato", [
    ...(gravada.numero === primeira.numero ? [] : ["número diferente"]),
    ...(gravada.status === "ok" && gravada.plano_escolhido === "essencial" && gravada.motivo === null ? [] : ["colunas"]),
    ...(gravada.valida_ate === somarDias(hoje, 7) ? [] : [`valida_ate ${gravada.valida_ate}`]),
  ]);

  const depois = await json<Negociacao>(await vendedor.pedir(`/api/negociacoes/${negociacaoId}`), 200, "ler");
  verificar("a negociação passou para a etapa cotacao e lista a cotação", [
    ...(depois.etapa === "cotacao" ? [] : [`etapa ${depois.etapa}`]),
    ...(depois.cotacoes.some((c) => c.id === primeira.id) ? [] : ["a cotação não aparece na lista"]),
  ]);

  // Cotação 2: corrige o valor para acima do teto e gera fora da tabela.
  const corrigida = await vendedor.pedir(`/api/negociacoes/${negociacaoId}`, {
    method: "PATCH",
    corpo: { veiculo: { ...negociacao.veiculo, valor_fipe_centavos: 15000001 } },
  });
  verificar("corrige o valor FIPE da negociação (PATCH)", esperarStatus(corrigida, 200));

  const segunda = await json<Gerada>(
    await vendedor.pedir("/api/cotacoes", { method: "POST", corpo: { negociacao_id: negociacaoId } }),
    201,
    "gerar cotação fora da tabela",
  );
  const fora = await json<CotacaoGravada>(await vendedor.pedir(`/api/cotacoes/${segunda.id}`), 200, "ler cotação");
  verificar(`fora da tabela também grava, sem planos e com o motivo (nº ${segunda.numero})`, [
    ...divergencias(fora, {
      status: "fora_da_tabela",
      motivo: "acima_do_teto",
      plano_escolhido: null,
      valida_ate: null,
      retrato: { status: "fora_da_tabela", motivo: "acima_do_teto", teto_centavos: 15000000, planos: [] },
    }),
    ...(fora.retrato.status === "fora_da_tabela" && fora.retrato.mensagem ? [] : ["sem mensagem"]),
  ]);
  verificar(
    "número em sequência",
    segunda.numero === primeira.numero + 1 ? [] : [`${primeira.numero} e depois ${segunda.numero}`],
  );

  const final = await json<Negociacao>(await vendedor.pedir(`/api/negociacoes/${negociacaoId}`), 200, "ler");
  verificar("a etapa continua cotacao (não volta)", final.etapa === "cotacao" ? [] : [`etapa ${final.etapa}`]);

  const deNovo = await json<CotacaoGravada>(await vendedor.pedir(`/api/cotacoes/${primeira.id}`), 200, "ler");
  verificar(
    "a primeira cotação continua igual depois de corrigir o veículo (é um retrato)",
    diferencasCompletas(deNovo, gravada),
  );

  return primeira.id;
}

// ---------- 4. A cotação gerada não muda ----------

async function conferirImutavel(vendedor: Navegador, credenciais: Credenciais, cotacaoId: string): Promise<void> {
  console.log("\n4. A cotação gerada não muda");
  const antes = await json<CotacaoGravada>(await vendedor.pedir(`/api/cotacoes/${cotacaoId}`), 200, "ler");

  for (const metodo of ["PATCH", "PUT", "DELETE"]) {
    const resposta = await vendedor.pedir(`/api/cotacoes/${cotacaoId}`, { method: metodo, corpo: { motivo: "x" } });
    verificar(`a API não tem ${metodo} para cotação (405)`, esperarStatus(resposta, 405));
  }

  // Direto no Supabase, com a chave pública e logado como vendedor: o banco não deixa.
  const banco = createClient<Database>(
    exigir("NEXT_PUBLIC_SUPABASE_URL"),
    exigir("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"),
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const { error: erroLogin } = await banco.auth.signInWithPassword({
    email: credenciais.email,
    password: credenciais.senha,
  });
  if (erroLogin) throw new Error(`Não consegui entrar como vendedor no Supabase: ${erroLogin.message}`);
  try {
    const { data: sessao } = await banco.auth.getUser();
    const { count, error: erroContagem } = await banco
      .from("clientes")
      .select("id", { count: "exact", head: true })
      .eq("nome", NOME_DO_CLIENTE)
      .eq("cadastrado_por", sessao.user?.id ?? "");
    verificar(
      "o cliente de teste é reaproveitado entre execuções (1 cadastro só)",
      erroContagem ? [erroContagem.message] : count === 1 ? [] : [`${count} cadastros`],
    );

    const alterar = await banco.from("cotacoes").update({ plano_escolhido: "principal" }).eq("id", cotacaoId).select("id");
    verificar(
      "direto no banco, o vendedor não altera a cotação",
      alterar.error || (alterar.data?.length ?? 0) === 0 ? [] : [`alterou ${alterar.data?.length} linha(s)`],
    );
    const apagar = await banco.from("cotacoes").delete().eq("id", cotacaoId).select("id");
    verificar(
      "direto no banco, o vendedor não apaga a cotação",
      apagar.error || (apagar.data?.length ?? 0) === 0 ? [] : [`apagou ${apagar.data?.length} linha(s)`],
    );
  } finally {
    await banco.auth.signOut();
  }

  const depois = await json<CotacaoGravada>(await vendedor.pedir(`/api/cotacoes/${cotacaoId}`), 200, "ler");
  verificar("a cotação continua idêntica", diferencasCompletas(depois, antes));
}

executar(async () => {
  const vendedor: Credenciais = {
    email: exigir("TESTE_VENDEDOR_EMAIL"),
    senha: exigir("TESTE_VENDEDOR_SENHA"),
  };
  const admin: Credenciais = { email: exigir("TESTE_ADMIN_EMAIL"), senha: exigir("TESTE_ADMIN_SENHA") };

  await exigirAppNoAr();
  console.log("Conferência do cotador");
  console.log(
    "ATENÇÃO: esta conferência grava 1 negociação e 2 cotações de teste, no nome do vendedor de teste.\n" +
      `O cliente "${NOME_DO_CLIENTE}" é reaproveitado. Cotação gravada não pode ser apagada.`,
  );

  const navAdmin = new Navegador();
  const navVendedor = new Navegador();
  if ((await entrar(navAdmin, admin)).status !== 200) throw new Error("Não consegui entrar como admin.");
  if ((await entrar(navVendedor, vendedor)).status !== 200) throw new Error("Não consegui entrar como vendedor.");

  try {
    await conferirSimulacao(navAdmin);
    const calculo = await conferirLimitesDoVendedor(navVendedor);
    const cotacaoId = await conferirFluxo(navVendedor, navAdmin, calculo);
    await conferirImutavel(navVendedor, vendedor, cotacaoId);
  } finally {
    await navAdmin.pedir("/api/sessao", { method: "DELETE" });
    await navVendedor.pedir("/api/sessao", { method: "DELETE" });
  }

  encerrar();
});
