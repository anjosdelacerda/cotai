/*
 * Um jeito único de as rotas /api responderem. Erro sempre em { codigo, mensagem }.
 * Nenhuma resposta da API fica em cache: elas dependem de quem está logado.
 */
import "server-only";
import { NextResponse } from "next/server";

export interface CorpoDeErro {
  codigo: string;
  mensagem: string;
}

/** Erro já pensado para a tela: status HTTP, código e mensagem em português. */
export class ErroHttp extends Error {
  constructor(
    readonly status: number,
    readonly codigo: string,
    mensagem: string,
  ) {
    super(mensagem);
    this.name = "ErroHttp";
  }
}

export const erros = {
  naoAutenticado: () => new ErroHttp(401, "nao_autenticado", "Sua sessão terminou. Entre de novo."),
  acessoDesativado: () =>
    new ErroHttp(403, "acesso_desativado", "Seu acesso está desativado. Fale com o administrador."),
  semPermissao: () => new ErroHttp(403, "sem_permissao", "Você não tem permissão para fazer isso."),
  entradaInvalida: (mensagem = "Confira os dados enviados.") =>
    new ErroHttp(400, "entrada_invalida", mensagem),
  naoEncontrado: (mensagem: string) => new ErroHttp(404, "nao_encontrado", mensagem),
  inesperado: () => new ErroHttp(500, "erro_inesperado", "Algo deu errado. Tente de novo."),
};

const SEM_CACHE = { "Cache-Control": "private, no-store" };

export function responderJson<T>(dados: T, status = 200): NextResponse<T> {
  return NextResponse.json(dados, { status, headers: SEM_CACHE });
}

export function responderErro(erro: ErroHttp): NextResponse<CorpoDeErro> {
  return NextResponse.json(
    { codigo: erro.codigo, mensagem: erro.message },
    { status: erro.status, headers: SEM_CACHE },
  );
}
