/*
 * O Supabase devolve no máximo 1.000 linhas por consulta. buscarTodas pede página por página
 * até vir uma incompleta. A consulta precisa ter ordem fixa (order) para as páginas não se repetirem.
 * Qualquer erro do banco vira exceção: falha nunca é tratada como "não achou".
 */
import type { PostgrestError } from "@supabase/supabase-js";

export const TAMANHO_DA_PAGINA = 1000;

interface RespostaDaPagina<T> {
  data: T[] | null;
  error: PostgrestError | null;
}

export class ErroDeBanco extends Error {
  readonly codigo = "erro_banco";

  constructor(onde: string, erro: PostgrestError) {
    super(`Falhou ao ler "${onde}": ${erro.message} (código ${erro.code})`);
    this.name = "ErroDeBanco";
  }
}

export async function buscarTodas<T>(
  onde: string,
  pagina: (de: number, ate: number) => PromiseLike<RespostaDaPagina<T>>,
): Promise<T[]> {
  const linhas: T[] = [];
  for (let de = 0; ; de += TAMANHO_DA_PAGINA) {
    const { data, error } = await pagina(de, de + TAMANHO_DA_PAGINA - 1);
    if (error) throw new ErroDeBanco(onde, error);
    const recebidas = data ?? [];
    linhas.push(...recebidas);
    if (recebidas.length < TAMANHO_DA_PAGINA) return linhas;
  }
}

/** Divide uma lista de ids em pedaços, para o filtro "in" não ficar grande demais na URL. */
export function emPedacos<T>(itens: T[], tamanho = 200): T[][] {
  const pedacos: T[][] = [];
  for (let i = 0; i < itens.length; i += tamanho) pedacos.push(itens.slice(i, i + tamanho));
  return pedacos;
}
