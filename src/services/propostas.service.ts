import type { EnvioRegistrado } from "@/features/propostas/types";
import { http } from "./http";

export const propostasService = {
  /** Anota que a proposta da cotação foi enviada pelo WhatsApp. A hora é a do servidor. */
  async registrarEnvio(cotacaoId: string): Promise<EnvioRegistrado> {
    const { data } = await http.post<EnvioRegistrado>(`/cotacoes/${encodeURIComponent(cotacaoId)}/envio`);
    return data;
  },
};
