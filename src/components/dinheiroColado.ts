/*
 * Como o CampoDinheiro lê o que foi colado. Função pura, separada para ter teste.
 */
import { lerReais } from "@/domain/cotacao/dinheiro";

/** O mesmo limite do campo: mais de 15 dígitos sai do inteiro seguro. */
export const MAXIMO_DE_DIGITOS = 15;

/** Ponto seguido de 1 ou 2 dígitos no fim é casa decimal ("77829.00"); com 3 é milhar ("77.829"). */
const DECIMAL_COM_PONTO = /^(\d+)\.(\d{1,2})$/;

/**
 * Centavos do texto colado, ou null se não der para ler.
 * - Só dígitos ("7782900") vale o mesmo que digitar: os dígitos são centavos (R$ 77.829,00).
 * - "77829.00": ponto como casa decimal.
 * - Com vírgula, milhar ou "R$" ("R$ 77.829,00", "77829,00"): lido por lerReais.
 */
export function centavosDoColado(texto: string): number | null {
  const limpo = texto.replace(/R\$/i, "").replace(/[\s ]/g, "");
  if (/^\d+$/.test(limpo)) {
    const digitos = limpo.replace(/^0+(?=\d)/, "");
    return digitos.length > MAXIMO_DE_DIGITOS ? null : Number(digitos);
  }
  const comPonto = DECIMAL_COM_PONTO.exec(limpo);
  if (comPonto) return lerReais(`${comPonto[1]},${comPonto[2]}`);
  return lerReais(limpo);
}
