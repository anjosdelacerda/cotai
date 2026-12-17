import type { Database } from "@/types/database.types";

export type Papel = Database["public"]["Enums"]["papel_usuario"];

export interface BaseDoUsuario {
  id: string;
  /** null quando o banco não deixa ler a base (acesso desativado). */
  nome: string | null;
}

/** Quem está logado, sempre lido da tabela perfis no servidor. */
export interface UsuarioSessao {
  id: string;
  nome: string;
  papel: Papel;
  base: BaseDoUsuario;
}

export interface DadosEntrar {
  email: string;
  senha: string;
  /** Caminho para onde ir depois de entrar; o servidor só aceita caminho interno. */
  volta?: string | null;
}

export interface RespostaEntrar {
  usuario: UsuarioSessao;
  destino: string;
}

export const ROTULO_DO_PAPEL: Record<Papel, string> = {
  vendedor: "Vendedor",
  admin: "Administrador",
};
