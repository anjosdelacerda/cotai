import type { EnvioRegistrado } from "@/features/propostas/types";
import { http } from "./http";

export const propostasService = {
  async registrarEnvio(cotacaoId: string): Promise<EnvioRegistrado> {
    const { data } = await http.post<EnvioRegistrado>(`/cotacoes/${encodeURIComponent(cotacaoId)}/envio`);
    return data;
  },
};
