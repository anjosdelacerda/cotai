import type { Database } from "@/types/database.types";

export type Papel = Database["public"]["Enums"]["papel_usuario"];

export interface BaseDoUsuario {
  id: string;
  nome: string | null;
}

export interface UsuarioSessao {
  id: string;
  nome: string;
  papel: Papel;
  base: BaseDoUsuario;
}

export interface DadosEntrar {
  email: string;
  senha: string;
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
