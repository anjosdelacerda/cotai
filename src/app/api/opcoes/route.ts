/* Opções do formulário: bases (com regionais e estados) e a base de quem está logado. */
import type { Opcoes } from "@/features/negociacoes/types";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { listarBasesComRegionais } from "@/server/repositorios/opcoes.repositorio";
import { exigirUsuario } from "@/server/sessao";

export const GET = rota(async () => {
  const { cliente, usuario } = await exigirUsuario();
  const bases = await listarBasesComRegionais(cliente);
  return responderJson<Opcoes>({ bases, base_do_usuario: usuario.base.id });
});
