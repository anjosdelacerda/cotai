/*
 * Quem está logado e o que pode fazer. Papel e ativo vêm SEMPRE da tabela perfis,
 * nunca do que o navegador mandou. Nas telas, cache() garante uma leitura por requisição.
 */
import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { UsuarioSessao } from "@/features/auth/types";
import { erros } from "@/server/http/respostas";
import { clienteSessao } from "@/server/supabase/clienteSessao";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";

export type SituacaoSessao =
  | { tipo: "anonimo" }
  | { tipo: "desativado" }
  | { tipo: "ativo"; usuario: UsuarioSessao };

/** Lê a sessão (getClaims, nunca getSession) e o perfil. Falha do banco vira exceção, não "anônimo". */
export async function lerSituacao(cliente: ClienteSupabase): Promise<SituacaoSessao> {
  const { data, error } = await cliente.auth.getClaims();
  if (error || !data) return { tipo: "anonimo" };

  const id = data.claims.sub;
  const { data: perfil, error: erroPerfil } = await cliente
    .from("perfis")
    .select("id, nome, papel, ativo, base_id, bases ( nome )")
    .eq("id", id)
    .maybeSingle();
  if (erroPerfil) throw new Error(`Falhou ao ler o perfil: ${erroPerfil.message} (código ${erroPerfil.code})`);
  if (!perfil || !perfil.ativo) return { tipo: "desativado" };

  return {
    tipo: "ativo",
    usuario: {
      id: perfil.id,
      nome: perfil.nome,
      papel: perfil.papel,
      base: { id: perfil.base_id, nome: perfil.bases?.nome ?? null },
    },
  };
}

/** Uma leitura por requisição nas telas do servidor (layouts e páginas). */
export const situacaoDaSessao = cache(async (): Promise<SituacaoSessao> => lerSituacao(await clienteSessao()));

// ---------- Telas ----------

export async function exigirUsuarioNaPagina(): Promise<UsuarioSessao> {
  const situacao = await situacaoDaSessao();
  if (situacao.tipo === "anonimo") redirect("/entrar");
  if (situacao.tipo === "desativado") redirect("/entrar?motivo=desativado");
  return situacao.usuario;
}

/** Vendedor que digitar um endereço de admin vai para o início. */
export async function exigirAdminNaPagina(): Promise<UsuarioSessao> {
  const usuario = await exigirUsuarioNaPagina();
  if (usuario.papel !== "admin") redirect("/inicio");
  return usuario;
}

// ---------- Rotas /api ----------

export interface SessaoDaRota {
  cliente: ClienteSupabase;
  usuario: UsuarioSessao;
}

function exigirAtivo(situacao: SituacaoSessao): UsuarioSessao {
  if (situacao.tipo === "anonimo") throw erros.naoAutenticado();
  if (situacao.tipo === "desativado") throw erros.acessoDesativado();
  return situacao.usuario;
}

/** Devolve o cliente da sessão junto, para a rota usar o mesmo nas consultas (RLS do usuário). */
export async function exigirUsuario(): Promise<SessaoDaRota> {
  const cliente = await clienteSessao();
  return { cliente, usuario: exigirAtivo(await lerSituacao(cliente)) };
}

export async function exigirAdmin(): Promise<SessaoDaRota> {
  const sessao = await exigirUsuario();
  if (sessao.usuario.papel !== "admin") throw erros.semPermissao();
  return sessao;
}

