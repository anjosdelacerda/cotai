/*
 * Máscaras e conferências dos campos da negociação. Funções puras: usadas na tela e no servidor.
 */

/** Só os dígitos, sem o 55 do Brasil quando vier com ele. */
export function digitosDoCelular(texto: string): string {
  const digitos = texto.replace(/\D/g, "");
  return digitos.length > 11 && digitos.startsWith("55") ? digitos.slice(2) : digitos;
}

/**
 * Máscara enquanto digita: (11) 99999-9999 para celular e (11) 3333-4444 para fixo.
 * Corta em 11 dígitos.
 */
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

/** DDD válido (11 a 99, sem zero) e 8 dígitos para fixo ou 9 começando com 9 para celular. */
export function celularValido(texto: string): boolean {
  const d = digitosDoCelular(texto);
  if (!/^[1-9][1-9]\d{8,9}$/.test(d)) return false;
  if (d.length === 11) return d[2] === "9";
  return /[2-5]/.test(d[2]);
}

/** Placa só com letras e números, em maiúsculas: "abc-1d23" → "ABC1D23". */
export function normalizarPlaca(texto: string): string {
  return texto.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 7);
}

/** Formato antigo (ABC1234) ou Mercosul (ABC1D23). */
export function placaValida(texto: string): boolean {
  return /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(normalizarPlaca(texto));
}

/** Para exibir: antigo com traço (ABC-1234); Mercosul sem traço (ABC1D23). */
export function formatarPlaca(texto: string): string {
  const placa = normalizarPlaca(texto);
  return /^[A-Z]{3}\d{4}$/.test(placa) ? `${placa.slice(0, 3)}-${placa.slice(3)}` : placa;
}

/** Maior valor em centavos que a coluna integer do banco guarda (R$ 21.474.836,47). */
export const LIMITE_CENTAVOS = 2_147_483_647;
