import type { NextRequest } from "next/server";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import { formatarData } from "@/features/cotacoes/formatos";
import { situacaoDaValidade } from "@/features/cotacoes/validade";
import type { EnvioRegistrado } from "@/features/propostas/types";
import { esquemaId } from "@/server/esquemas";
import { ErroHttp, erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCotacaoParaEnvio } from "@/server/repositorios/cotacoes.repositorio";
import { registrarEnvioDaProposta } from "@/server/repositorios/negociacoes.repositorio";
import { exigirUsuario } from "@/server/sessao";

export const POST = rota(async (_request: NextRequest, contexto: RouteContext<"/api/cotacoes/[id]/envio">) => {
  const { cliente } = await exigirUsuario();
  const { id } = await contexto.params;
  const naoEncontrada = () => erros.naoEncontrado("Cotação não encontrada.");
  if (!esquemaId.safeParse(id).success) throw naoEncontrada();

  const cotacao = await lerCotacaoParaEnvio(cliente, id);
  if (!cotacao) throw naoEncontrada();

  if (cotacao.status === "fora_da_tabela") {
    throw new ErroHttp(409, "fora_da_tabela", "Esta cotação está fora da tabela e não tem proposta para enviar.");
  }
  const agora = new Date();
  if (cotacao.valida_ate && situacaoDaValidade(cotacao.valida_ate, dataEmSaoPaulo(agora)) === "vencida") {
    throw new ErroHttp(
      409,
      "cotacao_vencida",
      `Esta cotação venceu em ${formatarData(cotacao.valida_ate)}. Gere uma nova cotação para enviar.`,
    );
  }

  const registrado = await registrarEnvioDaProposta(cliente, cotacao.negociacao_id, agora);
  if (!registrado) throw naoEncontrada();
  return responderJson<EnvioRegistrado>(registrado);
});
