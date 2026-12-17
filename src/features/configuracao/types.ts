import type { Papel } from "@/features/auth/types";

export interface UsuarioDaLista {
  id: string;
  nome: string;
  whatsapp: string;
  papel: Papel;
  base: { id: string; nome: string | null };
  ativo: boolean;
}
