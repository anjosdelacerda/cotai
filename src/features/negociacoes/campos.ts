import { dataEmSaoPaulo } from "@/domain/cotacao/datas";

export function digitosDoCelular(texto: string): string {
  const digitos = texto.replace(/\D/g, "");
  return digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
}

export function mascararCelular(texto: string): string {
  const d = digitosDoCelular(texto).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const ddd = d.slice(0, 2);
  const resto = d.slice(2);
  if (resto.length <= 4) return `(${ddd}) ${resto}`;
  const corte = d.length === 11 ? 5 : 4;
  return `(${ddd}) ${resto.slice(0, corte)}-${resto.slice(corte)}`;
}

export function celularValido(texto: string): boolean {
  const d = digitosDoCelular(texto);
  if (!/^[1-9][1-9]\d{8,9}$/.test(d)) return false;
  if (d.length === 11) return d[2] === "9";
  return /[2-5]/.test(d[2]);
}

export function normalizarPlaca(texto: string): string {
  return texto.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
}

export function placaValida(texto: string): boolean {
  return /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(normalizarPlaca(texto));
}

export function formatarPlaca(texto: string): string {
  const placa = normalizarPlaca(texto);
  return /^[A-Z]{3}\d{4}$/.test(placa) ? `${placa.slice(0, 3)}-${placa.slice(3)}` : placa;
}

export const LIMITE_CENTAVOS = 2_147_483_647;

export const ANO_MINIMO_DO_MODELO = 1900;

export function anoMaximoDoModelo(agora: Date): number {
  return Number(dataEmSaoPaulo(agora).slice(0, 4)) + 1;
}

export function anoDoModeloValido(ano: number, agora: Date): boolean {
  return Number.isInteger(ano) && ano >= ANO_MINIMO_DO_MODELO && ano <= anoMaximoDoModelo(agora);
}

export function mensagemDoAnoDoModelo(agora: Date): string {
  return `Informe um ano com 4 dígitos, entre ${ANO_MINIMO_DO_MODELO} e ${anoMaximoDoModelo(agora)}, ou deixe em branco.`;
}

export const MENSAGEM_VALOR_FIPE_ZERO = "O valor FIPE precisa ser maior que zero.";
