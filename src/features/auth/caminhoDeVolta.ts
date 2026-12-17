/*
 * Para onde ir depois de entrar. Só aceita caminho interno do próprio site;
 * endereço de fora, "//site", "/\site" e parecidos viram o padrão.
 * Função pura: usada no servidor (rota e tela de entrar) e no proxy.
 */

export const DESTINO_PADRAO = "/inicio";

const BASE_FICTICIA = "http://cotai.interno";

export function caminhoDeVolta(valor: string | null | undefined): string {
  if (typeof valor !== "string" || valor === "") return DESTINO_PADRAO;
  if (!valor.startsWith("/") || valor.startsWith("//") || valor.startsWith("/\\")) return DESTINO_PADRAO;
  // Caracteres de controle (inclui tab e quebra de linha, que o navegador ignora em URLs).
  if (/[\u0000-\u001f\u007f]/.test(valor)) return DESTINO_PADRAO;

  let url: URL;
  try {
    url = new URL(valor, BASE_FICTICIA);
  } catch {
    return DESTINO_PADRAO;
  }
  if (url.origin !== BASE_FICTICIA) return DESTINO_PADRAO;

  const caminho = url.pathname + url.search + url.hash;
  // Voltar para a própria tela de entrar não faz sentido.
  if (url.pathname === "/entrar" || url.pathname.startsWith("/api/")) return DESTINO_PADRAO;
  return caminho;
}
