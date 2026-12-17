import type { UsuarioDaLista } from "@/features/configuracao/types";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { listarUsuarios } from "@/server/repositorios/configuracao.repositorio";
import { exigirAdmin } from "@/server/sessao";

export const GET = rota(async () => {
  const { cliente } = await exigirAdmin();
  return responderJson<UsuarioDaLista[]>(await listarUsuarios(cliente));
});
