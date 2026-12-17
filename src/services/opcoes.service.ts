import type { Opcoes } from "@/features/negociacoes/types";
import { http } from "./http";

export const opcoesService = {
  async carregar(): Promise<Opcoes> {
    const { data } = await http.get<Opcoes>("/opcoes");
    return data;
  },
};
