/* Os números do Início, contados no banco com a sessão (RLS): do vendedor, os seus; do admin, os da equipe. */
import type { ResumoInicio } from "@/features/inicio/types";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { resumoDoInicio } from "@/server/repositorios/funil.repositorio";
import { exigirUsuario } from "@/server/sessao";

export const GET = rota(async () => {
  const { cliente } = await exigirUsuario();
  return responderJson<ResumoInicio>(await resumoDoInicio(cliente, new Date()));
});
