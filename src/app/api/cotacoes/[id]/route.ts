/* Devolve a cotação como foi gravada, sem recalcular. */
import type { NextRequest } from "next/server";
import type { CotacaoGravada } from "@/features/cotacoes/types";
import { esquemaId } from "@/server/esquemas";
import { erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCotacao } from "@/server/repositorios/cotacoes.repositorio";
import { exigirUsuario } from "@/server/sessao";

export const GET = rota(async (_request: NextRequest, contexto: RouteContext<"/api/cotacoes/[id]">) => {
  const { cliente } = await exigirUsuario();
  const { id } = await contexto.params;
  const naoEncontrada = () => erros.naoEncontrado("Cotação não encontrada.");
  if (!esquemaId.safeParse(id).success) throw naoEncontrada();

  const cotacao = await lerCotacao(cliente, id);
  if (!cotacao) throw naoEncontrada();
  return responderJson<CotacaoGravada>(cotacao);
});
