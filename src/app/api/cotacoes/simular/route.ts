import { nomesDoResultado } from "@/features/cotacoes/retrato";
import type { RespostaSimulacao } from "@/features/cotacoes/types";
import { calcularNoServidor } from "@/server/cotacao/calcular";
import { esquemaSimulacao } from "@/server/esquemas";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { exigirAdmin } from "@/server/sessao";

export const POST = rota(async (request) => {
  const { cliente } = await exigirAdmin();
  const pedido = await lerCorpo(request, esquemaSimulacao);
  const { resultado, catalogo } = await calcularNoServidor(cliente, pedido);
  const nomes = resultado.status === "erro" ? null : nomesDoResultado(resultado, catalogo);
  return responderJson<RespostaSimulacao>({ resultado, nomes });
});
