/*
 * Prova o login e a proteção com o app rodando (npm run acesso:conferir).
 * Endereço: ACESSO_URL (padrão http://localhost:3000). Usuários: variáveis TESTE_.
 * Não imprime e-mail, senha, cookie nem token.
 * Para provar o caso "acesso desativado", desativa o vendedor por alguns segundos e o reativa no fim.
 * Isso é feito logado como admin com a chave pública: o RLS de perfis já deixa o admin alterar,
 * então a chave secreta não é usada.
 */
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";
import { exigir, executar } from "./apoio/ambiente";

const BASE_URL = (process.env.ACESSO_URL ?? "http://localhost:3000").replace(/\/$/, "");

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
  for (const p of problemas) console.log(`          - ${p}`);
}

/** Um "navegador" mínimo: guarda os cookies em memória e não segue redirecionamento sozinho. */
class Navegador {
  private readonly cookies = new Map<string, string>();
  /** Atributos do último Set-Cookie de sessão, para conferir httpOnly e sameSite. */
  atributosDoCookie: string[] = [];

  async pedir(caminho: string, init: { method?: string; corpo?: unknown } = {}): Promise<Response> {
    const headers = new Headers({ Accept: "application/json, text/html" });
    if (this.cookies.size > 0) {
      headers.set("Cookie", [...this.cookies].map(([nome, valor]) => `${nome}=${valor}`).join("; "));
    }
    if (init.corpo !== undefined) headers.set("Content-Type", "application/json");

    const resposta = await fetch(`${BASE_URL}${caminho}`, {
      method: init.method ?? "GET",
      headers,
      body: init.corpo === undefined ? undefined : JSON.stringify(init.corpo),
      redirect: "manual",
    });
    this.guardarCookies(resposta);
    return resposta;
  }

  private guardarCookies(resposta: Response): void {
    for (const linha of resposta.headers.getSetCookie()) {
      const [par, ...atributos] = linha.split(";").map((parte) => parte.trim());
      const igual = par.indexOf("=");
      const nome = par.slice(0, igual);
      const valor = par.slice(igual + 1);
      const apagar =
        valor === "" || atributos.some((a) => /^max-age=0$/i.test(a) || /^max-age=-/i.test(a));
      if (apagar) this.cookies.delete(nome);
      else {
        this.cookies.set(nome, valor);
        this.atributosDoCookie = atributos.map((a) => a.toLowerCase());
      }
    }
  }

  get temCookies(): boolean {
    return this.cookies.size > 0;
  }
}

async function lerJson(resposta: Response): Promise<unknown> {
  const tipo = resposta.headers.get("content-type") ?? "";
  if (!tipo.includes("application/json")) return null;
  return resposta.json();
}

function campo(json: unknown, nome: string): unknown {
  return typeof json === "object" && json !== null ? (json as Record<string, unknown>)[nome] : undefined;
}

function esperarStatus(resposta: Response, status: number): string[] {
  return resposta.status === status ? [] : [`status ${resposta.status}, esperado ${status}`];
}

/** Confere um redirecionamento e para onde ele leva (caminho e, se pedido, o parâmetro volta). */
function esperarRedirecionamento(resposta: Response, caminho: string, volta?: string): string[] {
  if (resposta.status < 300 || resposta.status >= 400) {
    return [`status ${resposta.status}, esperado um redirecionamento`];
  }
  const destino = new URL(resposta.headers.get("location") ?? "", BASE_URL);
  const problemas: string[] = [];
  if (destino.origin !== new URL(BASE_URL).origin) problemas.push(`saiu do site: ${destino.origin}`);
  if (destino.pathname !== caminho) problemas.push(`foi para ${destino.pathname}, esperado ${caminho}`);
  if (volta !== undefined && destino.searchParams.get("volta") !== volta) {
    problemas.push(`volta=${destino.searchParams.get("volta")}, esperado ${volta}`);
  }
  return problemas;
}

async function esperarErroJson(resposta: Response, status: number, codigo: string): Promise<string[]> {
  const json = await lerJson(resposta);
  return [
    ...esperarStatus(resposta, status),
    ...(json === null ? ["a resposta não é JSON"] : []),
    ...(campo(json, "codigo") === codigo ? [] : [`codigo ${String(campo(json, "codigo"))}, esperado ${codigo}`]),
    ...(typeof campo(json, "mensagem") === "string" ? [] : ["sem mensagem"]),
  ];
}

interface Credenciais {
  email: string;
  senha: string;
}

async function entrar(navegador: Navegador, credenciais: Credenciais, volta?: string): Promise<Response> {
  return navegador.pedir("/api/sessao", { method: "POST", corpo: { ...credenciais, volta } });
}

/** Desativa o vendedor (como admin, pelo RLS), confere e reativa sempre, mesmo se algo falhar. */
async function conferirDesativado(vendedor: Credenciais, admin: Credenciais): Promise<void> {
  const banco = createClient<Database>(exigir("NEXT_PUBLIC_SUPABASE_URL"), exigir("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: erroAdmin } = await banco.auth.signInWithPassword({ email: admin.email, password: admin.senha });
  if (erroAdmin) throw new Error(`Não consegui entrar como admin no Supabase: ${erroAdmin.message}`);

  // Sessão do vendedor aberta ANTES de desativar: simula quem já estava logado.
  const jaLogado = new Navegador();
  await entrar(jaLogado, vendedor);
  const id = campo(await lerJson(await jaLogado.pedir("/api/sessao")), "id");
  if (typeof id !== "string") throw new Error("Não consegui ler o id do vendedor em /api/sessao.");

  const mudarAtivo = async (ativo: boolean) => {
    const { data, error } = await banco.from("perfis").update({ ativo }).eq("id", id).select("id");
    if (error || data.length !== 1) throw new Error(`Não consegui marcar ativo=${ativo} no vendedor.`);
  };

  await mudarAtivo(false);
  try {
    const novo = new Navegador();
    const login = await entrar(novo, vendedor);
    const json = await lerJson(login);
    verificar("login certo de desativado: 403, mensagem certa e sessão encerrada", [
      ...esperarStatus(login, 403),
      ...(campo(json, "mensagem") === "Seu acesso está desativado. Fale com o administrador."
        ? []
        : [`mensagem: ${JSON.stringify(campo(json, "mensagem"))}`]),
      ...(novo.temCookies ? ["ficou cookie de sessão"] : []),
    ]);

    verificar(
      "já logado e desativado: /inicio manda para /entrar?motivo=desativado",
      await (async () => {
        const resposta = await jaLogado.pedir("/inicio");
        const motivo = new URL(resposta.headers.get("location") ?? "", BASE_URL).searchParams.get("motivo");
        return [
          ...esperarRedirecionamento(resposta, "/entrar"),
          ...(motivo === "desativado" ? [] : [`motivo=${motivo}, esperado desativado`]),
        ];
      })(),
    );
    verificar(
      "já logado e desativado: /entrar abre (200) e não volta para o painel",
      esperarStatus(await jaLogado.pedir("/entrar?motivo=desativado"), 200),
    );
    verificar(
      "já logado e desativado: a API responde 403 acesso_desativado",
      await esperarErroJson(await jaLogado.pedir("/api/sessao"), 403, "acesso_desativado"),
    );
  } finally {
    await mudarAtivo(true);
    await jaLogado.pedir("/api/sessao", { method: "DELETE" });
    await banco.auth.signOut();
  }

  const deNovo = new Navegador();
  verificar("reativado, o vendedor volta a entrar", esperarStatus(await entrar(deNovo, vendedor), 200));
  await deNovo.pedir("/api/sessao", { method: "DELETE" });
}

executar(async () => {
  const vendedor: Credenciais = {
    email: exigir("TESTE_VENDEDOR_EMAIL"),
    senha: exigir("TESTE_VENDEDOR_SENHA"),
  };
  const admin: Credenciais = { email: exigir("TESTE_ADMIN_EMAIL"), senha: exigir("TESTE_ADMIN_SENHA") };

  try {
    await fetch(`${BASE_URL}/entrar`, { redirect: "manual" });
  } catch {
    throw new Error(`O app não respondeu em ${BASE_URL}. Rode npm run build e npm start (ou npm run dev) antes.`);
  }

  console.log(`Conferência do acesso em ${BASE_URL}`);

  // ---------- Sem login ----------
  console.log("\nSem login");
  const anonimo = new Navegador();
  verificar(
    "/inicio redireciona para /entrar, guardando a volta",
    esperarRedirecionamento(await anonimo.pedir("/inicio"), "/entrar", "/inicio"),
  );
  verificar(
    "/configuracao/usuarios redireciona para /entrar",
    esperarRedirecionamento(await anonimo.pedir("/configuracao/usuarios"), "/entrar", "/configuracao/usuarios"),
  );
  verificar(
    "/api/configuracao/usuarios responde 401 em JSON, sem redirecionar",
    await esperarErroJson(await anonimo.pedir("/api/configuracao/usuarios"), 401, "nao_autenticado"),
  );
  verificar("/entrar abre", esperarStatus(await anonimo.pedir("/entrar"), 200));

  // ---------- Senha errada ----------
  console.log("\nSenha errada");
  const errado = new Navegador();
  const respostaErrada = await entrar(errado, { email: vendedor.email, senha: `errada-${randomUUID()}` });
  const jsonErrado = await lerJson(respostaErrada);
  verificar("responde 401 com a mensagem certa e não abre sessão", [
    ...esperarStatus(respostaErrada, 401),
    ...(campo(jsonErrado, "mensagem") === "E-mail ou senha incorretos."
      ? []
      : [`mensagem: ${JSON.stringify(campo(jsonErrado, "mensagem"))}`]),
    ...(errado.temCookies ? ["gravou cookie de sessão"] : []),
  ]);
  const emailErrado = await entrar(errado, { email: `ninguem-${randomUUID()}@exemplo.com`, senha: vendedor.senha });
  verificar("e-mail inexistente recebe a mesma resposta", [
    ...esperarStatus(emailErrado, 401),
    ...(campo(await lerJson(emailErrado), "mensagem") === "E-mail ou senha incorretos."
      ? []
      : ["mensagem diferente da de senha errada"]),
  ]);

  // ---------- Vendedor ----------
  console.log("\nVendedor");
  const navVendedor = new Navegador();
  const loginVendedor = await entrar(navVendedor, vendedor);
  const jsonVendedor = await lerJson(loginVendedor);
  verificar("entra e o destino é /inicio", [
    ...esperarStatus(loginVendedor, 200),
    ...(campo(jsonVendedor, "destino") === "/inicio" ? [] : [`destino ${String(campo(jsonVendedor, "destino"))}`]),
    ...(navVendedor.temCookies ? [] : ["não gravou cookie de sessão"]),
  ]);
  verificar("o cookie da sessão é httpOnly e sameSite lax", [
    ...(navVendedor.atributosDoCookie.includes("httponly") ? [] : ["sem HttpOnly"]),
    ...(navVendedor.atributosDoCookie.includes("samesite=lax") ? [] : ["sem SameSite=Lax"]),
  ]);
  const sessaoVendedor = await lerJson(await navVendedor.pedir("/api/sessao"));
  verificar("GET /api/sessao diz que é vendedor, lido do perfil", [
    ...(campo(sessaoVendedor, "papel") === "vendedor" ? [] : [`papel ${String(campo(sessaoVendedor, "papel"))}`]),
    ...(typeof campo(sessaoVendedor, "nome") === "string" ? [] : ["sem nome"]),
    ...(campo(campo(sessaoVendedor, "base"), "id") === "ligados-internos" ? [] : ["base diferente"]),
  ]);
  verificar("/inicio abre", esperarStatus(await navVendedor.pedir("/inicio"), 200));
  verificar(
    "/configuracao/usuarios manda para /inicio",
    esperarRedirecionamento(await navVendedor.pedir("/configuracao/usuarios"), "/inicio"),
  );
  verificar(
    "/api/configuracao/usuarios responde 403",
    await esperarErroJson(await navVendedor.pedir("/api/configuracao/usuarios"), 403, "sem_permissao"),
  );
  verificar(
    "já logado, /entrar leva para /inicio",
    esperarRedirecionamento(await navVendedor.pedir("/entrar"), "/inicio"),
  );

  // ---------- Volta para fora do site ----------
  console.log("\nEndereço de volta");
  for (const volta of ["//exemplo.com", "https://exemplo.com/roubo", "/\\exemplo.com"]) {
    const nav = new Navegador();
    const destino = campo(await lerJson(await entrar(nav, vendedor, volta)), "destino");
    verificar(`login com volta ${volta} vai para /inicio`, destino === "/inicio" ? [] : [`destino ${String(destino)}`]);
    await nav.pedir("/api/sessao", { method: "DELETE" });
  }
  verificar(
    "já logado, /entrar?volta=//exemplo.com vai para /inicio",
    esperarRedirecionamento(await navVendedor.pedir("/entrar?volta=%2F%2Fexemplo.com"), "/inicio"),
  );
  verificar(
    "já logado, /entrar?volta=/cotacoes vai para /cotacoes (caminho interno vale)",
    esperarRedirecionamento(await navVendedor.pedir("/entrar?volta=%2Fcotacoes"), "/cotacoes"),
  );

  // ---------- Sair (vendedor) ----------
  const sairVendedor = await navVendedor.pedir("/api/sessao", { method: "DELETE" });
  verificar("vendedor sai (204) e os cookies são apagados", [
    ...esperarStatus(sairVendedor, 204),
    ...(navVendedor.temCookies ? ["sobrou cookie de sessão"] : []),
  ]);

  // ---------- Admin ----------
  console.log("\nAdmin");
  const navAdmin = new Navegador();
  verificar("entra", esperarStatus(await entrar(navAdmin, admin), 200));
  verificar("/configuracao/usuarios abre", esperarStatus(await navAdmin.pedir("/configuracao/usuarios"), 200));
  const lista = await navAdmin.pedir("/api/configuracao/usuarios");
  const usuarios = await lerJson(lista);
  const itens = Array.isArray(usuarios) ? usuarios : [];
  const camposEsperados = ["id", "nome", "whatsapp", "papel", "base", "ativo"];
  verificar("/api/configuracao/usuarios responde 200 com a lista", [
    ...esperarStatus(lista, 200),
    ...(Array.isArray(usuarios) ? [] : ["a resposta não é uma lista"]),
    ...(itens.some((u) => campo(u, "papel") === "admin") ? [] : ["a lista não traz o admin"]),
    ...(itens.some((u) => campo(u, "papel") === "vendedor") ? [] : ["a lista não traz o vendedor"]),
    ...camposEsperados
      .filter((c) => !itens.every((u) => campo(u, c) !== undefined))
      .map((c) => `falta o campo ${c}`),
  ]);

  // ---------- Depois de sair ----------
  console.log("\nDepois de sair");
  verificar("admin sai (204)", esperarStatus(await navAdmin.pedir("/api/sessao", { method: "DELETE" }), 204));
  verificar(
    "/api/configuracao/usuarios volta a responder 401",
    await esperarErroJson(await navAdmin.pedir("/api/configuracao/usuarios"), 401, "nao_autenticado"),
  );
  verificar(
    "/configuracao/usuarios volta a mandar para /entrar",
    esperarRedirecionamento(await navAdmin.pedir("/configuracao/usuarios"), "/entrar"),
  );

  // ---------- Acesso desativado ----------
  console.log("\nAcesso desativado");
  await conferirDesativado(vendedor, admin);

  console.log(`\nTotal: ${aprovadas} OK, ${reprovadas} FALHOU, de ${aprovadas + reprovadas} verificações.`);
  if (reprovadas > 0) process.exit(1);
});
