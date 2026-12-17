import type { NextRequest } from "next/server";
import { esquemaComposicao } from "@/features/configuracao/esquemas";
import { esquemaIdDeCadastro } from "@/server/configuracao/rotas";
import { erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { gravarComposicao } from "@/server/repositorios/planos.repositorio";
import { exigirAdmin } from "@/server/sessao";

export const PUT = rota(
  async (request: NextRequest, contexto: RouteContext<"/api/configuracao/planos/[id]/composicao/[regional]">) => {
    const { cliente } = await exigirAdmin();
    const { id, regional } = await contexto.params;
    const naoEncontrado = () => erros.naoEncontrado("Plano ou regional não encontrado.");
    if (!esquemaIdDeCadastro.safeParse(id).success || !esquemaIdDeCadastro.safeParse(regional).success) throw naoEncontrado();
    const composicao = await lerCorpo(request, esquemaComposicao);
    if (!(await gravarComposicao(cliente, id, regional, composicao))) throw naoEncontrado();
    return responderJson({ id, regional });
  },
);
