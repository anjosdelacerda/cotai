/*
 * Peças comuns dos scripts que conferem o app rodando (acesso:conferir e cotador:conferir):
 * um "navegador" mínimo com cookies em memória e o placar de OK e FALHOU.
 * Nada aqui imprime cookie, token, e-mail ou senha.
 */

export const BASE_URL = (process.env.ACESSO_URL ?? "http://localhost:3000").replace(/\/$/, "");

const placar = { aprovadas: 0, reprovadas: 0 };

export function verificar(descricao: string, problemas: string[]): void {
  if (problemas.length === 0) {
    placar.aprovadas++;
    console.log(`  OK      ${descricao}`);
    return;
  }
  placar.reprovadas++;
  console.log(`  FALHOU  ${descricao}`);
  for (const p of problemas) console.log(`          - ${p}`);
}

/** Um "navegador" mínimo: guarda os cookies em memória e não segue redirecionamento sozinho. */
export class Navegador {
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

export async function lerJson(resposta: Response): Promise<unknown> {
  const tipo = resposta.headers.get("content-type") ?? "";
  if (!tipo.includes("application/json")) return null;
  return resposta.json();
}

export function campo(json: unknown, nome: string): unknown {
  return typeof json === "object" && json !== null ? (json as Record<string, unknown>)[nome] : undefined;
}

export function esperarStatus(resposta: Response, status: number): string[] {
  return resposta.status === status ? [] : [`status ${resposta.status}, esperado ${status}`];
}

/** Confere um redirecionamento e para onde ele leva (caminho e, se pedido, o parâmetro volta). */
export function esperarRedirecionamento(resposta: Response, caminho: string, volta?: string): string[] {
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

export async function esperarErroJson(resposta: Response, status: number, codigo: string): Promise<string[]> {
  const json = await lerJson(resposta);
  return [
    ...esperarStatus(resposta, status),
    ...(json === null ? ["a resposta não é JSON"] : []),
    ...(campo(json, "codigo") === codigo ? [] : [`codigo ${String(campo(json, "codigo"))}, esperado ${codigo}`]),
    ...(typeof campo(json, "mensagem") === "string" ? [] : ["sem mensagem"]),
  ];
}

export interface Credenciais {
  email: string;
  senha: string;
}

export async function entrar(navegador: Navegador, credenciais: Credenciais, volta?: string): Promise<Response> {
  return navegador.pedir("/api/sessao", { method: "POST", corpo: { ...credenciais, volta } });
}

/** Desativa o vendedor (como admin, pelo RLS), confere e reativa sempre, mesmo se algo falhar. */
/** Mostra o total e sai com erro se algo falhou. */
export function encerrar(): void {
  const { aprovadas, reprovadas } = placar;
  console.log(`\nTotal: ${aprovadas} OK, ${reprovadas} FALHOU, de ${aprovadas + reprovadas} verificações.`);
  if (reprovadas > 0) process.exit(1);
}

/** Confere se o app está no ar antes de começar. */
export async function exigirAppNoAr(): Promise<void> {
  try {
    await fetch(`${BASE_URL}/entrar`, { redirect: "manual" });
  } catch {
    throw new Error(`O app não respondeu em ${BASE_URL}. Rode npm run build e npm start (ou npm run dev) antes.`);
  }
}
