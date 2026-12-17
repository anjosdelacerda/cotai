/*
 * Validade da cotação comparada com o dia de hoje em São Paulo (AAAA-MM-DD).
 * No próprio dia da validade ainda é válida. Função pura.
 */
export type SituacaoDaValidade = "valida" | "vencida" | "sem_validade";

export function situacaoDaValidade(validaAte: string | null, hoje: string): SituacaoDaValidade {
  if (validaAte === null) return "sem_validade";
  // AAAA-MM-DD compara certo como texto.
  return validaAte >= hoje ? "valida" : "vencida";
}

/** "2026-12-21" → "21/12". */
export function formatarDiaMes(data: string): string {
  const [, mes, dia] = data.split("-");
  return mes && dia ? `${dia}/${mes}` : data;
}

/** "Válida até 21/12", "Vencida", ou null quando não tem validade (fora da tabela). */
export function textoDaValidade(validaAte: string | null, hoje: string): string | null {
  const situacao = situacaoDaValidade(validaAte, hoje);
  if (situacao === "sem_validade" || validaAte === null) return null;
  return situacao === "valida" ? `Válida até ${formatarDiaMes(validaAte)}` : "Vencida";
}
