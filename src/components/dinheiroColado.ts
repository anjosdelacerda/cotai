import { lerReais } from "@/domain/cotacao/dinheiro";

export const MAXIMO_DE_DIGITOS = 15;

const DECIMAL_COM_PONTO = /^(\d+)\.(\d{1,2})$/;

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
