import { ANO_ZERO_KM, type ItemFipe } from "@/services/fipe.service";

export type DecisaoDoAno =
  | { tipo: "escolher"; item: ItemFipe }
  | { tipo: "varias" }
  | { tipo: "nenhuma" };

export function anoDoItem(item: ItemFipe, anoAtual: string): string {
  const ano = Number(item.code.split("-")[0]);
  return ano === ANO_ZERO_KM ? anoAtual : String(ano);
}

export function filtrarAnos(opcoes: ItemFipe[], texto: string, anoAtual: string): ItemFipe[] {
  const digitos = texto.replace(/\D/g, "");
  if (digitos === "") return opcoes;
  return opcoes.filter((item) => anoDoItem(item, anoAtual).startsWith(digitos));
}

export function decidirAno(texto: string, opcoes: ItemFipe[] | undefined, anoAtual: string): DecisaoDoAno {
  if (!/^\d{4}$/.test(texto) || !opcoes) return { tipo: "nenhuma" };
  const iguais = opcoes.filter((item) => anoDoItem(item, anoAtual) === texto);
  if (iguais.length === 1 && iguais[0]) return { tipo: "escolher", item: iguais[0] };
  return iguais.length > 1 ? { tipo: "varias" } : { tipo: "nenhuma" };
}
