/*
 * Muda a etapa da negociação no funil. Aceita só as 5 etapas; qualquer uma pode ir para qualquer outra.
 * A de outro vendedor responde 404 (o RLS esconde). etapa_mudou_em é do gatilho do banco.
 */
import type { NextRequest } from "next/server";
import type { EtapaMudada } from "@/features/funil/types";
import { esquemaId, esquemaMudarEtapa } from "@/server/esquemas";
import { erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { moverEtapa } from "@/server/repositorios/funil.repositorio";
import { exigirUsuario } from "@/server/sessao";

export const PATCH = rota(async (request: NextRequest, contexto: RouteContext<"/api/negociacoes/[id]/etapa">) => {
  const { cliente } = await exigirUsuario();
  const { id } = await contexto.params;
  const naoEncontrada = () => erros.naoEncontrado("Negociação não encontrada.");
  if (!esquemaId.safeParse(id).success) throw naoEncontrada();

  const { etapa } = await lerCorpo(request, esquemaMudarEtapa);
  const mudada = await moverEtapa(cliente, id, etapa);
  if (!mudada) throw naoEncontrada();
  return responderJson<EtapaMudada>(mudada);
});
