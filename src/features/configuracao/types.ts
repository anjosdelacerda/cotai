import type { Papel } from "@/features/auth/types";

/** Um usuário na lista da Configuração (GET /api/configuracao/usuarios). */
export interface UsuarioDaLista {
  id: string;
  nome: string;
  /** DDD e número, sem o 55. */
  whatsapp: string;
  papel: Papel;
  base: { id: string; nome: string | null };
  ativo: boolean;
}
