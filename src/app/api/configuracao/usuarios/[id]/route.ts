import type { NextRequest } from "next/server";
import { esquemaUsuario } from "@/features/configuracao/esquemas";
import { problemaNaAutoEdicao } from "@/features/configuracao/regras";
import { esquemaId } from "@/server/esquemas";
import { ErroHttp, erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { alterarUsuario } from "@/server/repositorios/configuracao.repositorio";
import { exigirAdmin } from "@/server/sessao";

export const PATCH = rota(async (request: NextRequest, contexto: RouteContext<"/api/configuracao/usuarios/[id]">) => {
  const { cliente, usuario } = await exigirAdmin();
  const { id } = await contexto.params;
  const naoEncontrado = () => erros.naoEncontrado("Usuário não encontrado.");
  if (!esquemaId.safeParse(id).success) throw naoEncontrado();

  const dados = await lerCorpo(request, esquemaUsuario);
  const problema = problemaNaAutoEdicao(usuario.id, id, dados);
  if (problema) throw new ErroHttp(409, "proprio_acesso", problema);

  if (!(await alterarUsuario(cliente, id, dados))) throw naoEncontrado();
  return responderJson({ id });
});
