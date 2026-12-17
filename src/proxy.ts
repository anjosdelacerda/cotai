/*
 * Roda antes de toda página e rota /api (menos arquivos estáticos).
 * Renova a sessão com getClaims() e barra quem não entrou:
 *   - página: vai para /entrar, guardando para onde a pessoa ia;
 *   - /api: 401 em JSON, sem redirecionar.
 * Aqui só se confere SE há login. Papel e acesso ativo são conferidos no servidor (src/server/sessao.ts).
 */
import { NextResponse, type NextRequest } from "next/server";
import { clienteSessaoNoProxy } from "@/server/supabase/clienteSessao";

const LIVRES_EXATOS = new Set(["/entrar", "/api/sessao"]);
const LIVRES_PREFIXOS = ["/proposta/"];

function ehLivre(caminho: string): boolean {
  return LIVRES_EXATOS.has(caminho) || LIVRES_PREFIXOS.some((p) => caminho.startsWith(p));
}

function ehApi(caminho: string): boolean {
  return caminho === "/api" || caminho.startsWith("/api/");
}

export async function proxy(request: NextRequest) {
  const { cliente, aplicar } = clienteSessaoNoProxy(request);
  // Tem que vir antes de montar a resposta: se o token for renovado, os cookies novos entram nela.
  const { data, error } = await cliente.auth.getClaims();
  const logado = !error && data !== null;

  const { pathname, search } = request.nextUrl;
  if (logado || ehLivre(pathname)) return aplicar(NextResponse.next({ request }));

  if (ehApi(pathname)) {
    return aplicar(
      NextResponse.json(
        { codigo: "nao_autenticado", mensagem: "Sua sessão terminou. Entre de novo." },
        { status: 401, headers: { "Cache-Control": "private, no-store" } },
      ),
    );
  }

  const entrar = new URL("/entrar", request.url);
  entrar.search = "";
  if (pathname !== "/") entrar.searchParams.set("volta", pathname + search);
  return aplicar(NextResponse.redirect(entrar));
}

export const config = {
  // Fora: arquivos do Next e qualquer arquivo com extensão (ícone, imagens).
  matcher: ["/((?!_next/static|_next/image|.*\\.[^/]+$).*)"],
};
