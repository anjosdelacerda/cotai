/*
 * Lembra, só nesta aba e enquanto a página não recarrega, qual cotação acabou de ser gerada.
 * Serve para o aviso "Cotação nº ... gerada" aparecer na hora de gerar e não ao abrir a cotação depois.
 * Não vai para a URL de propósito: recarregar ou abrir o link de novo não mostra o aviso.
 */
const geradasAgora = new Set<string>();

export function marcarComoRecemGerada(id: string): void {
  geradasAgora.add(id);
}

export function foiRecemGerada(id: string): boolean {
  return geradasAgora.has(id);
}

export function esquecerRecemGerada(id: string): void {
  geradasAgora.delete(id);
}
