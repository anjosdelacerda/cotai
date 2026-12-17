/* Cria a negociação (cliente + veículo) em "novo_lead", em nome de quem está logado. */
import type { NegociacaoCriada } from "@/features/negociacoes/types";
import { esquemaNovaNegociacao } from "@/server/esquemas";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { criarNegociacao } from "@/server/repositorios/negociacoes.repositorio";
import { exigirUsuario } from "@/server/sessao";

export const POST = rota(async (request) => {
  const { cliente, usuario } = await exigirUsuario();
  const dados = await lerCorpo(request, esquemaNovaNegociacao);
  const id = await criarNegociacao(cliente, usuario.id, dados);
  return responderJson<NegociacaoCriada>({ id }, 201);
});
