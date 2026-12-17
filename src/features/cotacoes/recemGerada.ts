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
