/*
 * Cliente do Supabase com a chave pública e os cookies da requisição (@supabase/ssr).
 * Criado a cada requisição; nunca compartilhado. O RLS vale com o usuário logado.
 * Cookies httpOnly: o navegador não lê o token, e não fala direto com o Supabase.
 */
import "server-only";
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { createServerClient, type CookieOptionsWithName } from "@supabase/ssr";
import type { ClienteSupabase } from "./criarClienteSecreto";
import type { Database } from "@/types/database.types";

const opcoesDosCookies: CookieOptionsWithName = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

function configuracao(): { url: string; chavePublica: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chavePublica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !chavePublica) {
    throw new Error("Faltam NEXT_PUBLIC_SUPABASE_URL ou NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no ambiente.");
  }
  return { url, chavePublica };
}

/** Para rotas /api e telas do servidor. Em tela (Server Component) não dá para gravar cookie; o proxy cuida disso. */
export async function clienteSessao(): Promise<ClienteSupabase> {
  const { url, chavePublica } = configuracao();
  const loja = await cookies();

  return createServerClient<Database>(url, chavePublica, {
    cookieOptions: opcoesDosCookies,
    cookies: {
      getAll: () => loja.getAll(),
      setAll: (novos) => {
        try {
          for (const { name, value, options } of novos) loja.set(name, value, { ...options, ...opcoesDosCookies });
        } catch {
          // Server Component: não pode gravar cookie. O proxy já renovou a sessão nesta requisição.
        }
      },
    },
  });
}

/**
 * Para o proxy: lê os cookies da requisição e guarda os novos (e os cabeçalhos de cache)
 * para aplicar em qualquer resposta, inclusive num redirecionamento.
 */
export function clienteSessaoNoProxy(request: NextRequest): {
  cliente: ClienteSupabase;
  aplicar: <R extends NextResponse>(resposta: R) => R;
} {
  const { url, chavePublica } = configuracao();
  const novosCookies: { name: string; value: string; options: CookieOptionsWithName }[] = [];
  const cabecalhos: Record<string, string> = {};

  const cliente = createServerClient<Database>(url, chavePublica, {
    cookieOptions: opcoesDosCookies,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (novos, headers) => {
        for (const { name, value, options } of novos) {
          request.cookies.set(name, value);
          novosCookies.push({ name, value, options: { ...options, ...opcoesDosCookies } });
        }
        Object.assign(cabecalhos, headers);
      },
    },
  });

  const aplicar = <R extends NextResponse>(resposta: R): R => {
    for (const { name, value, options } of novosCookies) resposta.cookies.set(name, value, options);
    for (const [nome, valor] of Object.entries(cabecalhos)) resposta.headers.set(nome, valor);
    return resposta;
  };

  return { cliente, aplicar };
}
