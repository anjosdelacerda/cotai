import type {
  DadosCliente,
  DadosNegociacao,
  DadosVeiculo,
  Negociacao,
  NegociacaoCriada,
} from "@/features/negociacoes/types";
import { http } from "./http";

export interface CorrecaoNegociacao {
  base?: string;
  cliente?: DadosCliente;
  veiculo?: DadosVeiculo;
}

export const negociacoesService = {
  async criar(dados: DadosNegociacao): Promise<NegociacaoCriada> {
    const { data } = await http.post<NegociacaoCriada>("/negociacoes", dados);
    return data;
  },

  async ler(id: string): Promise<Negociacao> {
    const { data } = await http.get<Negociacao>(`/negociacoes/${encodeURIComponent(id)}`);
    return data;
  },

  async corrigir(id: string, correcao: CorrecaoNegociacao): Promise<Negociacao> {
    const { data } = await http.patch<Negociacao>(`/negociacoes/${encodeURIComponent(id)}`, correcao);
    return data;
  },
};
