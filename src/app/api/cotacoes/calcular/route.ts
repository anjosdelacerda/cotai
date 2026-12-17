/*
 * Só calcula, não grava. A data é sempre a de hoje em São Paulo: se vier data, é recusada.
 * Responde 200 com o resultado do domínio (ok, fora_da_tabela ou erro), para a tela mostrar
 * a mensagem do erro sem perder os cartões.
 */
import type { ResultadoCotacao } from "@/domain/cotacao/tipos";
import { calcularNoServidor, hojeEmSaoPaulo } from "@/server/cotacao/calcular";
import { esquemaCalculo } from "@/server/esquemas";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { exigirUsuario } from "@/server/sessao";

export const POST = rota(async (request) => {
  const { cliente } = await exigirUsuario();
  const pedido = await lerCorpo(request, esquemaCalculo);
  const { resultado } = await calcularNoServidor(cliente, { ...pedido, data: hojeEmSaoPaulo() });
  return responderJson<ResultadoCotacao>(resultado);
});
