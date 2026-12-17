import type { EtapaMudada, NegociacaoNoFunil } from "@/features/funil/types";
import type {
  DadosCliente,
  DadosNegociacao,
  DadosVeiculo,
  EtapaFunil,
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

  /** Todas as que quem está logado pode ver, para o funil. */
  async listar(): Promise<NegociacaoNoFunil[]> {
    const { data } = await http.get<NegociacaoNoFunil[]>("/negociacoes");
    return data;
  },

  async moverEtapa(id: string, etapa: EtapaFunil): Promise<EtapaMudada> {
    const { data } = await http.patch<EtapaMudada>(`/negociacoes/${encodeURIComponent(id)}/etapa`, { etapa });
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
