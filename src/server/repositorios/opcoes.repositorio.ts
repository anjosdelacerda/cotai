/* Opções do formulário: bases com as regionais e os estados de cada uma. Lido com a sessão (RLS). */
import "server-only";
import type { BaseComRegionais } from "@/features/negociacoes/types";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { buscarTodas } from "@/server/supabase/paginar";

export async function listarBasesComRegionais(cliente: ClienteSupabase): Promise<BaseComRegionais[]> {
  const [bases, ligacoes, regionais, ufs] = await Promise.all([
    buscarTodas("bases", (de, ate) => cliente.from("bases").select("id, nome").order("nome").range(de, ate)),
    buscarTodas("base_regionais", (de, ate) =>
      cliente.from("base_regionais").select("base_id, regional_id").order("base_id").order("regional_id").range(de, ate),
    ),
    buscarTodas("regionais", (de, ate) => cliente.from("regionais").select("id, nome").order("nome").range(de, ate)),
    buscarTodas("regional_ufs", (de, ate) =>
      cliente.from("regional_ufs").select("uf, regional_id").order("uf").range(de, ate),
    ),
  ]);

  const regionaisCompletas = regionais.map((r) => ({
    id: r.id,
    nome: r.nome,
    ufs: ufs.filter((u) => u.regional_id === r.id).map((u) => u.uf),
  }));

  return bases.map((b) => ({
    id: b.id,
    nome: b.nome,
    regionais: regionaisCompletas.filter((r) =>
      ligacoes.some((l) => l.base_id === b.id && l.regional_id === r.id),
    ),
  }));
}
