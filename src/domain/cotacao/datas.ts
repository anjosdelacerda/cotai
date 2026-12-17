/*
 * Datas no formato AAAA-MM-DD. A conta é feita em UTC para não depender do fuso da máquina.
 */

const FORMATO_DATA = /^(\d{4})-(\d{2})-(\d{2})$/;

const formatoSaoPaulo = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Sao_Paulo",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** O dia de hoje (ou de `agora`) em America/Sao_Paulo, em AAAA-MM-DD. */
export function dataEmSaoPaulo(agora: Date): string {
  const partes = formatoSaoPaulo.formatToParts(agora);
  const parte = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((p) => p.type === tipo)?.value ?? "";
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

function lerData(data: string): Date | null {
  const partes = FORMATO_DATA.exec(data);
  if (!partes) return null;
  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const utc = new Date(Date.UTC(ano, mes - 1, dia));
  const existe =
    utc.getUTCFullYear() === ano && utc.getUTCMonth() === mes - 1 && utc.getUTCDate() === dia;
  return existe ? utc : null;
}

function escreverData(utc: Date): string {
  const ano = String(utc.getUTCFullYear()).padStart(4, "0");
  const mes = String(utc.getUTCMonth() + 1).padStart(2, "0");
  const dia = String(utc.getUTCDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

/** AAAA-MM-DD e o dia existe no calendário. */
export function dataValida(data: string): boolean {
  return lerData(data) !== null;
}

/** Soma dias a uma data AAAA-MM-DD. */
export function somarDias(data: string, dias: number): string {
  const utc = lerData(data);
  if (!utc) throw new RangeError(`Data inválida: ${data}`);
  utc.setUTCDate(utc.getUTCDate() + dias);
  return escreverData(utc);
}
