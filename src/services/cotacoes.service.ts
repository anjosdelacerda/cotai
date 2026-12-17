import type {
  CotacaoCriada,
  CotacaoGravada,
  CotacaoNaLista,
  PedidoCalculo,
  PedidoGerar,
  PedidoSimulacao,
  RespostaSimulacao,
  ResultadoCotacao,
} from "@/features/cotacoes/types";
import { http } from "./http";

export const cotacoesService = {
  /** Só calcula, com a data de hoje. A resposta pode ser ok, fora_da_tabela ou erro. */
  async calcular(pedido: PedidoCalculo, sinal?: AbortSignal): Promise<ResultadoCotacao> {
    const { data } = await http.post<ResultadoCotacao>("/cotacoes/calcular", pedido, { signal: sinal });
    return data;
  },

  /** Só admin: calcula em outra data. Não grava. */
  async simular(pedido: PedidoSimulacao, sinal?: AbortSignal): Promise<RespostaSimulacao> {
    const { data } = await http.post<RespostaSimulacao>("/cotacoes/simular", pedido, { signal: sinal });
    return data;
  },

  async gerar(pedido: PedidoGerar): Promise<CotacaoCriada> {
    const { data } = await http.post<CotacaoCriada>("/cotacoes", pedido);
    return data;
  },

  /** Mais recentes primeiro. */
  async listar(): Promise<CotacaoNaLista[]> {
    const { data } = await http.get<CotacaoNaLista[]>("/cotacoes");
    return data;
  },

  async ler(id: string): Promise<CotacaoGravada> {
    const { data } = await http.get<CotacaoGravada>(`/cotacoes/${encodeURIComponent(id)}`);
    return data;
  },
};
