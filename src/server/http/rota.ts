/*
 * Envolve o handler de uma rota /api: qualquer erro vira { codigo, mensagem } com o status certo.
 * Erro que não é ErroHttp (banco, bug) vai para o log do servidor e a tela recebe só uma mensagem genérica.
 */
import "server-only";
import type { NextRequest } from "next/server";
import { ErroHttp, erros, responderErro } from "./respostas";

type Handler<C> = (request: NextRequest, contexto: C) => Promise<Response>;

export function rota<C>(handler: Handler<C>): Handler<C> {
  return async (request, contexto) => {
    try {
      return await handler(request, contexto);
    } catch (erro) {
      if (erro instanceof ErroHttp) return responderErro(erro);
      console.error(`[api] ${request.method} ${request.nextUrl.pathname}:`, erro);
      return responderErro(erros.inesperado());
    }
  };
}
