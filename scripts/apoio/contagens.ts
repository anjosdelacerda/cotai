/* Quantidade de linhas por tabela: o que o dados.json manda ter e o que o banco tem. */
import type { Catalogo } from "@/domain/cotacao/tipos";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import type { Database } from "@/types/database.types";

export type NomeTabela = keyof Database["public"]["Tables"];

export const TABELAS_CONTADAS = [
  "regionais",
  "regional_ufs",
  "bases",
  "base_regionais",
  "categorias",
  "servicos",
  "adicionais",
  "adicional_conflitos",
  "planos",
  "plano_regionais",
  "plano_servicos",
  "plano_adicionais",
  "listas_de_veiculos",
  "lista_marcas",
  "lista_modelos",
  "tabelas_de_preco",
  "faixas",
  "faixa_mensalidades",
] as const;

export type TabelaContada = (typeof TABELAS_CONTADAS)[number];

const somar = <T>(itens: T[], quanto: (item: T) => number): number =>
  itens.reduce((total, item) => total + quanto(item), 0);

export function contarNoJson(dados: Catalogo): Record<TabelaContada, number> {
  const composicoes = dados.planos.flatMap((p) => Object.values(p.composicao));
  const marcas = Object.values(dados.listas_de_veiculos).flatMap((lista) => Object.values(lista).flat());
  const faixas = dados.tabelas.flatMap((t) => t.faixas);

  return {
    regionais: dados.regionais.length,
    regional_ufs: somar(dados.regionais, (r) => r.ufs.length),
    bases: dados.bases.length,
    base_regionais: somar(dados.bases, (b) => b.regionais.length),
    categorias: dados.categorias.length,
    servicos: dados.servicos.length,
    adicionais: dados.adicionais.length,
    adicional_conflitos: somar(dados.adicionais, (a) => a.conflita_com.length),
    planos: dados.planos.length,
    plano_regionais: somar(dados.planos, (p) => p.regionais.length),
    plano_servicos: somar(composicoes, (c) => c.servicos.length),
    plano_adicionais: somar(composicoes, (c) => c.adicionais.length),
    listas_de_veiculos: Object.keys(dados.listas_de_veiculos).length,
    lista_marcas: marcas.length,
    lista_modelos: somar(marcas, (m) => m.familias.length + m.versoes.length),
    tabelas_de_preco: dados.tabelas.length,
    faixas: faixas.length,
    faixa_mensalidades: somar(faixas, (f) => Object.keys(f.mensalidades).length),
  };
}

/** Contagem exata (head: true não traz linhas, então não esbarra no limite de 1.000). */
export async function contarLinhas(cliente: ClienteSupabase, tabela: NomeTabela): Promise<number> {
  const { count, error } = await cliente
    .from(tabela)
    .select("*", { count: "exact", head: true });
  if (error) throw new Error(`Falhou ao contar "${tabela}": ${error.message} (código ${error.code})`);
  if (count === null) throw new Error(`O banco não devolveu a contagem de "${tabela}".`);
  return count;
}

export async function contarNoBanco(cliente: ClienteSupabase): Promise<Record<TabelaContada, number>> {
  const contagens = await Promise.all(TABELAS_CONTADAS.map((t) => contarLinhas(cliente, t)));
  return Object.fromEntries(TABELAS_CONTADAS.map((t, i) => [t, contagens[i]])) as Record<
    TabelaContada,
    number
  >;
}
