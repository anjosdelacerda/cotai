/*
 * Prova que o banco está certo (npm run banco:conferir):
 *  a) os 10 casos de conferência com o catálogo lido do banco;
 *  b) os 25 casos da contraprova com o catálogo lido do banco;
 *  c) o acesso de verdade com a chave pública (sem login, vendedor e admin).
 * Não grava cliente, negociação nem cotação.
 */
import { randomUUID } from "node:crypto";
import { createClient, type PostgrestSingleResponse } from "@supabase/supabase-js";
import { cotar } from "@/domain/cotacao/cotar";
import { diferencasCompletas, divergencias } from "@/domain/cotacao/testes/conferir";
import { casosContraprova, conferirContraprova } from "@/domain/cotacao/testes/contraprova.casos";
import { catalogoReal, dados } from "@/domain/cotacao/testes/dadosReais";
import type { EntradaCotacao, ResultadoCotacao } from "@/domain/cotacao/tipos";
import { carregarCatalogo } from "@/server/repositorios/catalogo.repositorio";
import { criarClienteSecreto, type ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import type { Database } from "@/types/database.types";
import { exigir, executar } from "./apoio/ambiente";
import { contarLinhas } from "./apoio/contagens";

const url = exigir("NEXT_PUBLIC_SUPABASE_URL");
const chavePublica = exigir("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const secreto = criarClienteSecreto({ url, chaveSecreta: exigir("SUPABASE_SECRET_KEY") });

/** Código do Postgres para "permissão negada". */
const PERMISSAO_NEGADA = "42501";

let aprovadas = 0;
let reprovadas = 0;

function verificar(descricao: string, problemas: string[]): void {
  if (problemas.length === 0) {
    aprovadas++;
    console.log(`  OK      ${descricao}`);
    return;
  }
  reprovadas++;
  console.log(`  FALHOU  ${descricao}`);
  for (const p of problemas.slice(0, 5)) console.log(`          - ${p}`);
  if (problemas.length > 5) console.log(`          - e mais ${problemas.length - 5}`);
}

function clientePublico(): ClienteSupabase {
  return createClient<Database>(url, chavePublica, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

async function cotarComBanco(entrada: EntradaCotacao): Promise<ResultadoCotacao> {
  const catalogo = await carregarCatalogo(secreto, {
    base: entrada.base,
    uf: entrada.uf,
    data: entrada.data,
    marca: entrada.marca,
  });
  return cotar(entrada, catalogo);
}

// ---------- a) casos de conferência ----------

async function conferirCasos(): Promise<void> {
  console.log("\na) Casos de conferência do dados.json, com o catálogo do banco");
  for (const caso of dados.casos_de_conferencia.casos) {
    const doBanco = await cotarComBanco(caso.entrada);
    const doJson = cotar(caso.entrada, catalogoReal);
    verificar(`${caso.id} — ${caso.titulo}`, [
      ...divergencias(doBanco, caso.esperado),
      ...diferencasCompletas(doBanco, doJson).map((d) => `banco x dados.json: ${d}`),
    ]);
  }
}

// ---------- b) contraprova ----------

async function conferirContraprovaNoBanco(): Promise<void> {
  console.log("\nb) Contraprova, com o catálogo do banco");
  for (const caso of casosContraprova) {
    verificar(caso.nome, await conferirContraprova(caso, cotarComBanco));
  }
}

// ---------- c) acesso ----------

interface RespostaDoBanco {
  error: { code: string; message: string } | null;
}

function negado(resposta: RespostaDoBanco): string[] {
  if (!resposta.error) return ["o banco deixou passar"];
  return resposta.error.code === PERMISSAO_NEGADA
    ? []
    : [`negou, mas por outro motivo: ${resposta.error.message} (código ${resposta.error.code})`];
}

async function entrar(papel: "VENDEDOR" | "ADMIN"): Promise<{ cliente: ClienteSupabase; id: string }> {
  const cliente = clientePublico();
  const { data, error } = await cliente.auth.signInWithPassword({
    email: exigir(`TESTE_${papel}_EMAIL`),
    password: exigir(`TESTE_${papel}_SENHA`),
  });
  if (error) throw new Error(`Não consegui entrar como ${papel.toLowerCase()}: ${error.message}`);
  return { cliente, id: data.user.id };
}

async function lerUm<T>(consulta: PromiseLike<PostgrestSingleResponse<T>>): Promise<T> {
  const resposta = await consulta;
  if (resposta.error) throw new Error(`Falhou ao ler com a chave secreta: ${resposta.error.message}`);
  return resposta.data;
}

async function contarDiaADia(): Promise<Record<string, number>> {
  const tabelas = ["clientes", "negociacoes", "cotacoes"] as const;
  const contagens = await Promise.all(tabelas.map((t) => contarLinhas(secreto, t)));
  return Object.fromEntries(tabelas.map((t, i) => [t, contagens[i]]));
}

async function conferirAcesso(): Promise<void> {
  console.log("\nc) Acesso com a chave pública");
  const antes = await contarDiaADia();

  // Sem login
  const anonimo = clientePublico();
  for (const tabela of ["regionais", "clientes", "cotacoes"] as const) {
    verificar(`sem login: ler ${tabela} é negado`, negado(await anonimo.from(tabela).select("*").limit(1)));
  }

  const adicional = await lerUm(
    secreto.from("adicionais").select("id, preco_centavos").order("id").limit(1).single(),
  );
  const precoDoAdicional = async () =>
    (await lerUm(secreto.from("adicionais").select("preco_centavos").eq("id", adicional.id).single()))
      .preco_centavos;

  // Vendedor
  const vendedor = await entrar("VENDEDOR");
  try {
    const faixas = await vendedor.cliente.from("faixas").select("id").limit(5);
    verificar(
      "vendedor: lê as faixas",
      faixas.error
        ? [`erro: ${faixas.error.message}`]
        : faixas.data.length > 0
          ? []
          : ["não veio nenhuma faixa"],
    );

    const mudarPreco = await vendedor.cliente
      .from("adicionais")
      .update({ preco_centavos: adicional.preco_centavos + 1 })
      .eq("id", adicional.id)
      .select("id");
    const precoDepois = await precoDoAdicional();
    if (precoDepois !== adicional.preco_centavos) {
      // Desfaz antes de relatar, para não deixar o preço errado no banco.
      await secreto.from("adicionais").update({ preco_centavos: adicional.preco_centavos }).eq("id", adicional.id);
    }
    verificar("vendedor: mudar o preço de um adicional não altera nenhuma linha", [
      ...((mudarPreco.data?.length ?? 0) > 0 ? [`alterou ${mudarPreco.data?.length} linha(s)`] : []),
      ...(precoDepois !== adicional.preco_centavos ? ["o preço mudou no banco (já desfeito)"] : []),
    ]);

    const virarAdmin = await vendedor.cliente
      .from("perfis")
      .update({ papel: "admin" })
      .eq("id", vendedor.id)
      .select("id");
    const papelDepois = (await lerUm(secreto.from("perfis").select("papel").eq("id", vendedor.id).single()))
      .papel;
    if (papelDepois !== "vendedor") {
      await secreto.from("perfis").update({ papel: "vendedor" }).eq("id", vendedor.id);
    }
    verificar("vendedor: tentar virar admin não altera nenhuma linha", [
      ...((virarAdmin.data?.length ?? 0) > 0 ? [`alterou ${virarAdmin.data?.length} linha(s)`] : []),
      ...(papelDepois !== "vendedor" ? ["o papel mudou no banco (já desfeito)"] : []),
    ]);

    const inserirCotacao = await vendedor.cliente.from("cotacoes").insert({
      negociacao_id: randomUUID(),
      criada_por: vendedor.id,
      data_cotacao: "2026-12-14",
      valida_ate: "2026-12-21",
      status: "ok",
      retrato: {},
    });
    verificar("vendedor: inserir direto em cotacoes é negado", negado(inserirCotacao));
  } finally {
    await vendedor.cliente.auth.signOut();
  }

  // Admin
  const admin = await entrar("ADMIN");
  try {
    const regravar = await admin.cliente
      .from("adicionais")
      .update({ preco_centavos: adicional.preco_centavos })
      .eq("id", adicional.id)
      .select("id");
    verificar(
      "admin: regravar um adicional com o mesmo preço altera 1 linha",
      regravar.error
        ? [`erro: ${regravar.error.message}`]
        : regravar.data.length === 1
          ? []
          : [`alterou ${regravar.data.length} linha(s)`],
    );
  } finally {
    await admin.cliente.auth.signOut();
  }

  const depois = await contarDiaADia();
  verificar(
    "sem sujeira: clientes, negociações e cotações com a mesma quantidade de antes",
    Object.keys(antes)
      .filter((t) => antes[t] !== depois[t])
      .map((t) => `${t}: antes ${antes[t]}, depois ${depois[t]}`),
  );
}

executar(async () => {
  console.log("Conferência do banco");
  await conferirCasos();
  await conferirContraprovaNoBanco();
  await conferirAcesso();

  console.log(`\nTotal: ${aprovadas} OK, ${reprovadas} FALHOU, de ${aprovadas + reprovadas} verificações.`);
  if (reprovadas > 0) process.exit(1);
});
