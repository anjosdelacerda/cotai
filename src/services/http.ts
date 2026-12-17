/*
 * Axios único do navegador. Fala só com as rotas /api do próprio site.
 * Toda falha vira ErroApi { codigo, mensagem }, inclusive queda de rede.
 */
import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

export interface CorpoDeErro {
  codigo: string;
  mensagem: string;
}

export class ErroApi extends Error implements CorpoDeErro {
  readonly codigo: string;
  /** null quando nem chegou resposta (rede). */
  readonly status: number | null;

  constructor(status: number | null, { codigo, mensagem }: CorpoDeErro) {
    super(mensagem);
    this.name = "ErroApi";
    this.codigo = codigo;
    this.status = status;
  }

  get mensagem(): string {
    return this.message;
  }
}

interface ConfiguracaoComOpcoes extends InternalAxiosRequestConfig {
  /** Quando true, um 401 não leva para /entrar (a própria tela trata). */
  semRedirecionarEm401?: boolean;
}

declare module "axios" {
  interface AxiosRequestConfig {
    semRedirecionarEm401?: boolean;
  }
}

const ERRO_DE_REDE: CorpoDeErro = {
  codigo: "sem_conexao",
  mensagem: "Sem conexão com o servidor. Confira sua internet e tente de novo.",
};

const ERRO_DESCONHECIDO: CorpoDeErro = {
  codigo: "erro_inesperado",
  mensagem: "Algo deu errado. Tente de novo.",
};

function ehCorpoDeErro(valor: unknown): valor is CorpoDeErro {
  if (typeof valor !== "object" || valor === null) return false;
  const { codigo, mensagem } = valor as Record<string, unknown>;
  return typeof codigo === "string" && typeof mensagem === "string";
}

function irParaEntrar(): void {
  if (typeof window === "undefined" || window.location.pathname === "/entrar") return;
  const volta = window.location.pathname + window.location.search;
  // Recarrega do zero (sem estado do painel) e não deixa a página sem sessão no histórico.
  window.location.replace(`/entrar?volta=${encodeURIComponent(volta)}`);
}

export const http = axios.create({
  baseURL: "/api",
  timeout: 20_000,
  headers: { "Content-Type": "application/json" },
});

http.interceptors.response.use(
  (resposta) => resposta,
  (erro: unknown) => {
    if (!(erro instanceof AxiosError)) return Promise.reject(new ErroApi(null, ERRO_DESCONHECIDO));

    const resposta = erro.response;
    if (!resposta) return Promise.reject(new ErroApi(null, ERRO_DE_REDE));

    const config = erro.config as ConfiguracaoComOpcoes | undefined;
    if (resposta.status === 401 && !config?.semRedirecionarEm401) irParaEntrar();

    const corpo = ehCorpoDeErro(resposta.data) ? resposta.data : ERRO_DESCONHECIDO;
    return Promise.reject(new ErroApi(resposta.status, { codigo: corpo.codigo, mensagem: corpo.mensagem }));
  },
);
