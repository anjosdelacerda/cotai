/*
 * Lista os usuários (perfis). Só admin.
 * Usa o cliente da sessão: o RLS de perfis já deixa o admin ver todos, então a chave secreta não é necessária.
 */
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { exigirAdmin } from "@/server/sessao";
import { buscarTodas } from "@/server/supabase/paginar";
import type { UsuarioDaLista } from "@/features/configuracao/types";

export const GET = rota(async () => {
  const { cliente } = await exigirAdmin();

  const perfis = await buscarTodas("perfis", (de, ate) =>
    cliente
      .from("perfis")
      .select("id, nome, whatsapp, papel, ativo, base_id, bases ( nome )")
      .order("nome")
      .order("id")
      .range(de, ate),
  );

  return responderJson<UsuarioDaLista[]>(
    perfis.map((p) => ({
      id: p.id,
      nome: p.nome,
      whatsapp: p.whatsapp,
      papel: p.papel,
      base: { id: p.base_id, nome: p.bases?.nome ?? null },
      ativo: p.ativo,
    })),
  );
});
