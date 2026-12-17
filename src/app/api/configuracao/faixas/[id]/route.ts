import type { NextRequest } from "next/server";
import { z } from "zod";
import { esquemaFaixa } from "@/features/configuracao/esquemas";
import { erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { alterarFaixa } from "@/server/repositorios/tabelas.repositorio";
import { exigirAdmin } from "@/server/sessao";

const esquemaIdDaFaixa = z.coerce.number().int().positive();

export const PATCH = rota(async (request: NextRequest, contexto: RouteContext<"/api/configuracao/faixas/[id]">) => {
  const { cliente } = await exigirAdmin();
  const naoEncontrada = () => erros.naoEncontrado("Faixa não encontrada.");
  const lido = esquemaIdDaFaixa.safeParse((await contexto.params).id);
  if (!lido.success) throw naoEncontrada();
  const dados = await lerCorpo(request, esquemaFaixa);
  if (!(await alterarFaixa(cliente, lido.data, dados))) throw naoEncontrada();
  return responderJson({ id: lido.data });
});
