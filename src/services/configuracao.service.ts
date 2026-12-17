import type { Composicao, DadosDaFaixa, RecursoDeConfiguracao } from "@/features/configuracao/types";
import { http } from "./http";

const caminho = (recurso: RecursoDeConfiguracao, id?: string) =>
  id === undefined ? `/configuracao/${recurso}` : `/configuracao/${recurso}/${encodeURIComponent(id)}`;

export const configuracaoService = {
  async listar<T>(recurso: RecursoDeConfiguracao): Promise<T[]> {
    const { data } = await http.get<T[]>(caminho(recurso));
    return data;
  },

  async ler<T>(recurso: RecursoDeConfiguracao, id: string): Promise<T> {
    const { data } = await http.get<T>(caminho(recurso, id));
    return data;
  },

  async criar<D>(recurso: RecursoDeConfiguracao, dados: D): Promise<string> {
    const { data } = await http.post<{ id: string }>(caminho(recurso), dados);
    return data.id;
  },

  async alterar<D>(recurso: RecursoDeConfiguracao, id: string, dados: D): Promise<string> {
    const { data } = await http.patch<{ id: string }>(caminho(recurso, id), dados);
    return data.id;
  },

  async excluir(recurso: RecursoDeConfiguracao, id: string): Promise<void> {
    await http.delete(caminho(recurso, id));
  },

  async gravarComposicao(planoId: string, regionalId: string, composicao: Composicao): Promise<void> {
    await http.put(`${caminho("planos", planoId)}/composicao/${encodeURIComponent(regionalId)}`, composicao);
  },

  async alterarFaixa(id: number, dados: DadosDaFaixa): Promise<void> {
    await http.patch(`/configuracao/faixas/${id}`, dados);
  },
};
