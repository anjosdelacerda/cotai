import type { NextRequest } from "next/server";
import { esquemaDadosDaTabela } from "@/features/configuracao/esquemas";
import type { TabelaDetalhada } from "@/features/configuracao/types";
import { esquemaIdDeCadastro } from "@/server/configuracao/rotas";
import { hojeEmSaoPaulo } from "@/server/cotacao/calcular";
import { erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { alterarTabela, lerTabela } from "@/server/repositorios/tabelas.repositorio";
import { exigirAdmin } from "@/server/sessao";

type Contexto = RouteContext<"/api/configuracao/tabelas/[id]">;

const naoEncontrada = () => erros.naoEncontrado("Tabela de preços não encontrada.");

async function idDaTabela(contexto: Contexto): Promise<string> {
  const { id } = await contexto.params;
  if (!esquemaIdDeCadastro.safeParse(id).success) throw naoEncontrada();
  return id;
}

export const GET = rota(async (_request: NextRequest, contexto: Contexto) => {
  const { cliente } = await exigirAdmin();
  const tabela = await lerTabela(cliente, await idDaTabela(contexto), hojeEmSaoPaulo());
  if (!tabela) throw naoEncontrada();
  return responderJson<TabelaDetalhada>(tabela);
});

export const PATCH = rota(async (request: NextRequest, contexto: Contexto) => {
  const { cliente } = await exigirAdmin();
  const id = await idDaTabela(contexto);
  const dados = await lerCorpo(request, esquemaDadosDaTabela);
  if (!(await alterarTabela(cliente, id, dados, hojeEmSaoPaulo()))) throw naoEncontrada();
  return responderJson({ id });
});
