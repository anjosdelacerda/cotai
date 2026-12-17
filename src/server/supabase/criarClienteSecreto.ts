/*
 * Cria o cliente do Supabase com a chave secreta. Ignora o RLS: só o servidor e os scripts usam.
 * Não tem "server-only" para que os scripts (tsx) consigam importar; quem roda dentro do Next
 * deve usar clienteSecreto.ts, que tem a trava do build.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database.types";

export type ClienteSupabase = SupabaseClient<Database>;

export interface ConfiguracaoClienteSecreto {
  url: string;
  chaveSecreta: string;
}

export function criarClienteSecreto({ url, chaveSecreta }: ConfiguracaoClienteSecreto): ClienteSupabase {
  if (typeof window !== "undefined") {
    throw new Error("O cliente com a chave secreta não pode ser criado no navegador.");
  }
  return createClient<Database>(url, chaveSecreta, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
