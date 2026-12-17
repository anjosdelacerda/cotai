export const DESTINO_PADRAO = "/inicio";

const BASE_FICTICIA = "http://pancore.interno";

export function caminhoDeVolta(valor: string | null | undefined): string {
  if (typeof valor !== "string" || valor === "") return DESTINO_PADRAO;
  if (!valor.startsWith("/") || valor.startsWith("//") || valor.startsWith("/\\")) return DESTINO_PADRAO;
  if (/[\u0000-\u001f\u007f]/.test(valor)) return DESTINO_PADRAO;

  let url: URL;
  try {
    url = new URL(valor, BASE_FICTICIA);
  } catch {
    return DESTINO_PADRAO;
  }
  if (url.origin !== BASE_FICTICIA) return DESTINO_PADRAO;

  const caminho = url.pathname + url.search + url.hash;
  if (url.pathname === "/entrar" || url.pathname.startsWith("/api/")) return DESTINO_PADRAO;
  return caminho;
}
