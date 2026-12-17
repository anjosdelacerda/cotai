/*
 * Cliente com a chave secreta para o código do Next (rotas e servidor).
 * "server-only" faz o build falhar se um componente do navegador importar este arquivo.
 */
import "server-only";
import { criarClienteSecreto, type ClienteSupabase } from "./criarClienteSecreto";

let cliente: ClienteSupabase | null = null;

export function clienteSecreto(): ClienteSupabase {
  if (cliente) return cliente;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chaveSecreta = process.env.SUPABASE_SECRET_KEY;
  if (!url || !chaveSecreta) {
    throw new Error("Faltam NEXT_PUBLIC_SUPABASE_URL ou SUPABASE_SECRET_KEY no ambiente do servidor.");
  }

  cliente = criarClienteSecreto({ url, chaveSecreta });
  return cliente;
}
