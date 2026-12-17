import type { DadosEntrar, RespostaEntrar, UsuarioSessao } from "@/features/auth/types";
import { http } from "./http";

export const sessaoService = {
  async entrar(dados: DadosEntrar): Promise<RespostaEntrar> {
    const { data } = await http.post<RespostaEntrar>("/sessao", dados, { semRedirecionarEm401: true });
    return data;
  },

  async sair(): Promise<void> {
    await http.delete("/sessao", { semRedirecionarEm401: true });
  },

  async atual(): Promise<UsuarioSessao> {
    const { data } = await http.get<UsuarioSessao>("/sessao");
    return data;
  },
};
