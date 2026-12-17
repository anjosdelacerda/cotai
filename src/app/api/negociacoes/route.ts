/*
 * GET: as negociações que quem está logado pode ver (RLS: o vendedor, as suas; o admin, todas), para o funil.
 * POST: cria a negociação (cliente + veículo) em "novo_lead", em nome de quem está logado.
 */
import type { NegociacaoNoFunil } from "@/features/funil/types";
import type { NegociacaoCriada } from "@/features/negociacoes/types";
import { esquemaNovaNegociacao } from "@/server/esquemas";
import { responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { listarNegociacoes } from "@/server/repositorios/funil.repositorio";
import { criarNegociacao } from "@/server/repositorios/negociacoes.repositorio";
import { exigirUsuario } from "@/server/sessao";

export const GET = rota(async () => {
  const { cliente } = await exigirUsuario();
  return responderJson<NegociacaoNoFunil[]>(await listarNegociacoes(cliente));
});

export const POST = rota(async (request) => {
  const { cliente, usuario } = await exigirUsuario();
  const dados = await lerCorpo(request, esquemaNovaNegociacao);
  const id = await criarNegociacao(cliente, usuario.id, dados);
  return responderJson<NegociacaoCriada>({ id }, 201);
});
