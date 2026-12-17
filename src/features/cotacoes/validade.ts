export type SituacaoDaValidade = "valida" | "vencida" | "sem_validade";

export function situacaoDaValidade(validaAte: string | null, hoje: string): SituacaoDaValidade {
  if (validaAte === null) return "sem_validade";
  return validaAte >= hoje ? "valida" : "vencida";
}

export function formatarDiaMes(data: string): string {
  const [, mes, dia] = data.split("-");
  return mes && dia ? `${dia}/${mes}` : data;
}

export function textoDaValidade(validaAte: string | null, hoje: string): string | null {
  const situacao = situacaoDaValidade(validaAte, hoje);
  if (situacao === "sem_validade" || validaAte === null) return null;
  return situacao === "valida" ? `Válida até ${formatarDiaMes(validaAte)}` : "Vencida";
}
