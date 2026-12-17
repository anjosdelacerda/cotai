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
