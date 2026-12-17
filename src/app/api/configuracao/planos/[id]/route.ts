import type { NextRequest } from "next/server";
import { esquemaDadosDoPlano } from "@/features/configuracao/esquemas";
import type { PlanoDetalhado } from "@/features/configuracao/types";
import { esquemaIdDeCadastro } from "@/server/configuracao/rotas";
import { erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { excluirItem } from "@/server/repositorios/configuracao.repositorio";
import { alterarPlano, lerPlano } from "@/server/repositorios/planos.repositorio";
import { exigirAdmin } from "@/server/sessao";

type Contexto = RouteContext<"/api/configuracao/planos/[id]">;

const naoEncontrado = () => erros.naoEncontrado("Plano não encontrado.");

async function idDoPlano(contexto: Contexto): Promise<string> {
  const { id } = await contexto.params;
  if (!esquemaIdDeCadastro.safeParse(id).success) throw naoEncontrado();
  return id;
}

export const GET = rota(async (_request: NextRequest, contexto: Contexto) => {
  const { cliente } = await exigirAdmin();
  const plano = await lerPlano(cliente, await idDoPlano(contexto));
  if (!plano) throw naoEncontrado();
  return responderJson<PlanoDetalhado>(plano);
});

export const PATCH = rota(async (request: NextRequest, contexto: Contexto) => {
  const { cliente } = await exigirAdmin();
  const id = await idDoPlano(contexto);
  const dados = await lerCorpo(request, esquemaDadosDoPlano);
  if (!(await alterarPlano(cliente, id, dados))) throw naoEncontrado();
  return responderJson({ id });
});

export const DELETE = rota(async (_request: NextRequest, contexto: Contexto) => {
  const { cliente } = await exigirAdmin();
  const id = await idDoPlano(contexto);
  if (!(await excluirItem(cliente, "planos", id))) throw naoEncontrado();
  return responderJson({ id });
});
