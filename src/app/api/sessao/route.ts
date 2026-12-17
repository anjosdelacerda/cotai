/*
 * Sessão: POST entra, DELETE sai, GET diz quem está logado.
 * O navegador só fala com esta rota; quem fala com o Supabase é o servidor.
 */
import { z } from "zod";
import { caminhoDeVolta } from "@/features/auth/caminhoDeVolta";
import type { RespostaEntrar, UsuarioSessao } from "@/features/auth/types";
import { ErroHttp, erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import { exigirUsuario, lerSituacao } from "@/server/sessao";
import { clienteSessao } from "@/server/supabase/clienteSessao";

const esquemaEntrar = z.object({
  email: z.string().trim().min(1, "Informe o e-mail.").max(320).pipe(z.email("Informe um e-mail válido.")),
  senha: z.string().min(1, "Informe a senha.").max(200),
  volta: z.string().max(2000).nullish(),
});

const credenciaisInvalidas = () =>
  new ErroHttp(401, "credenciais_invalidas", "E-mail ou senha incorretos.");

export const POST = rota(async (request) => {
  const { email, senha, volta } = await lerCorpo(request, esquemaEntrar);
  const cliente = await clienteSessao();

  const { error } = await cliente.auth.signInWithPassword({ email, password: senha });
  if (error) {
    // Credencial errada não diz qual dos dois. Outras falhas (rede, limite) vão para o log.
    if (error.code === "invalid_credentials" || error.status === 400) throw credenciaisInvalidas();
    if (error.status === 429) {
      throw new ErroHttp(429, "muitas_tentativas", "Muitas tentativas seguidas. Aguarde um pouco e tente de novo.");
    }
    console.error("[api] POST /api/sessao: falha no login:", error.code ?? error.status);
    throw erros.inesperado();
  }

  const situacao = await lerSituacao(cliente);
  if (situacao.tipo !== "ativo") {
    // Login certo, mas sem perfil ou desativado: encerra a sessão que acabou de abrir.
    await cliente.auth.signOut({ scope: "local" });
    throw erros.acessoDesativado();
  }

  return responderJson<RespostaEntrar>({ usuario: situacao.usuario, destino: caminhoDeVolta(volta) });
});

export const DELETE = rota(async () => {
  const cliente = await clienteSessao();
  const { error } = await cliente.auth.signOut({ scope: "local" });
  // Mesmo se o Supabase falhar, os cookies já foram apagados pelo signOut local.
  if (error) console.error("[api] DELETE /api/sessao:", error.code ?? error.status);
  return new Response(null, { status: 204, headers: { "Cache-Control": "private, no-store" } });
});

export const GET = rota(async () => {
  const { usuario } = await exigirUsuario();
  return responderJson<UsuarioSessao>(usuario);
});
