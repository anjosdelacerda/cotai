/*
 * Calcula a cotação no servidor: catálogo lido do banco (com o RLS de quem está logado) + cotar().
 * Usado por calcular, simular e gerar. Nada aqui grava.
 */
import "server-only";
import { cotar } from "@/domain/cotacao/cotar";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import type { Catalogo, EntradaCotacao, ResultadoCotacao } from "@/domain/cotacao/tipos";
import { carregarCatalogo } from "@/server/repositorios/catalogo.repositorio";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";

export interface CalculoNoServidor {
  resultado: ResultadoCotacao;
  catalogo: Catalogo;
}

/** A data da cotação é sempre a de hoje em São Paulo. */
export const hojeEmSaoPaulo = (): string => dataEmSaoPaulo(new Date());

export async function calcularNoServidor(
  cliente: ClienteSupabase,
  entrada: EntradaCotacao,
): Promise<CalculoNoServidor> {
  const catalogo = await carregarCatalogo(cliente, {
    base: entrada.base,
    uf: entrada.uf,
    data: entrada.data,
    marca: entrada.marca,
  });
  return { resultado: cotar(entrada, catalogo), catalogo };
}
