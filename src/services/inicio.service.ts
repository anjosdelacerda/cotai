import type { ResumoInicio } from "@/features/inicio/types";
import { http } from "./http";

export const inicioService = {
  async resumo(): Promise<ResumoInicio> {
    const { data } = await http.get<ResumoInicio>("/inicio");
    return data;
  },
};
