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
