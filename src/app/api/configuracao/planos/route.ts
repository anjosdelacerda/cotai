import type { NextRequest } from "next/server";
import { esquemaNovoPlano } from "@/features/configuracao/esquemas";
import type { PlanoDaLista } from "@/features/configuracao/types";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { criarPlano, listarPlanos } from "@/server/repositorios/planos.repositorio";
import { exigirAdmin } from "@/server/sessao";

export const GET = rota(async () => {
  const { cliente } = await exigirAdmin();
  return responderJson<PlanoDaLista[]>(await listarPlanos(cliente));
});

export const POST = rota(async (request: NextRequest) => {
  const { cliente } = await exigirAdmin();
  const dados = await lerCorpo(request, esquemaNovoPlano);
  return responderJson({ id: await criarPlano(cliente, dados) }, 201);
});
