/* Lê e corrige uma negociação. A de outro vendedor responde 404 (o RLS esconde). */
import type { NextRequest } from "next/server";
import type { Negociacao } from "@/features/negociacoes/types";
import { esquemaCorrecaoNegociacao, esquemaId } from "@/server/esquemas";
import { erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { corrigirNegociacao, lerNegociacao } from "@/server/repositorios/negociacoes.repositorio";
import { exigirUsuario } from "@/server/sessao";

const naoEncontrada = () => erros.naoEncontrado("Negociação não encontrada.");

async function idValido(contexto: RouteContext<"/api/negociacoes/[id]">): Promise<string> {
  const { id } = await contexto.params;
  if (!esquemaId.safeParse(id).success) throw naoEncontrada();
  return id;
}

export const GET = rota(async (_request: NextRequest, contexto: RouteContext<"/api/negociacoes/[id]">) => {
  const { cliente } = await exigirUsuario();
  const negociacao = await lerNegociacao(cliente, await idValido(contexto));
  if (!negociacao) throw naoEncontrada();
  return responderJson<Negociacao>(negociacao);
});

export const PATCH = rota(async (request: NextRequest, contexto: RouteContext<"/api/negociacoes/[id]">) => {
  const { cliente } = await exigirUsuario();
  const id = await idValido(contexto);
  const correcao = await lerCorpo(request, esquemaCorrecaoNegociacao);
  if (!(await corrigirNegociacao(cliente, id, correcao))) throw naoEncontrada();

  const negociacao = await lerNegociacao(cliente, id);
  if (!negociacao) throw naoEncontrada();
  return responderJson<Negociacao>(negociacao);
});
