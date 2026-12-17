/*
 * GET: lista as cotações que quem está logado pode ver (RLS), mais recentes primeiro.
 * POST: gera a cotação. Recebe só a negociação e os ajustes; veículo, data, regional e preços
 * são do servidor. Grava o retrato (R26), inclusive fora da tabela. Resultado "erro" não grava.
 */
import type { CotacaoCriada, CotacaoNaLista } from "@/features/cotacoes/types";
import { montarRetrato } from "@/features/cotacoes/retrato";
import { calcularNoServidor, hojeEmSaoPaulo } from "@/server/cotacao/calcular";
import { esquemaGerar } from "@/server/esquemas";
import { ErroHttp, erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { gravarCotacao, listarCotacoes } from "@/server/repositorios/cotacoes.repositorio";
import { avancarParaCotacao, lerNegociacao } from "@/server/repositorios/negociacoes.repositorio";
import { exigirUsuario } from "@/server/sessao";

export const GET = rota(async () => {
  const { cliente } = await exigirUsuario();
  return responderJson<CotacaoNaLista[]>(await listarCotacoes(cliente));
});

export const POST = rota(async (request) => {
  const { cliente, usuario } = await exigirUsuario();
  const pedido = await lerCorpo(request, esquemaGerar);

  // Com a sessão: se a pessoa não enxerga a negociação, para aqui.
  const negociacao = await lerNegociacao(cliente, pedido.negociacao_id);
  if (!negociacao) throw erros.naoEncontrado("Negociação não encontrada.");

  const data = hojeEmSaoPaulo();
  const { veiculo } = negociacao;
  const { resultado, catalogo } = await calcularNoServidor(cliente, {
    data,
    base: negociacao.base.id,
    uf: veiculo.uf,
    tipo: veiculo.tipo,
    marca: veiculo.marca,
    modelo: veiculo.modelo,
    ano_modelo: veiculo.ano_modelo,
    valor_fipe_centavos: veiculo.valor_fipe_centavos,
    plano: pedido.plano,
    adicionais: pedido.adicionais,
    adesoes: pedido.adesoes,
    cupom_pct: pedido.cupom_pct,
  });

  if (resultado.status === "erro") throw new ErroHttp(422, resultado.codigo, resultado.mensagem);

  const retrato = montarRetrato({
    resultado,
    catalogo,
    data,
    cliente: negociacao.cliente,
    veiculo,
    base: {
      id: negociacao.base.id,
      nome: negociacao.base.nome ?? catalogo.bases.find((b) => b.id === negociacao.base.id)?.nome ?? negociacao.base.id,
    },
    cotadoPor: { id: usuario.id, nome: usuario.nome },
  });

  const criada = await gravarCotacao({ negociacaoId: negociacao.id, criadaPor: usuario.id, retrato });
  await avancarParaCotacao(cliente, negociacao.id);

  return responderJson<CotacaoCriada>(criada, 201);
});
