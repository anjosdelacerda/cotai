/*
 * Dinheiro é sempre inteiro, em centavos.
 * A única divisão do cálculo arredonda meio centavo para cima (R17), só com conta inteira.
 */

/** numerador ÷ divisor, arredondando meio centavo para cima. Os dois são inteiros, numerador ≥ 0 e divisor > 0. */
export function dividirArredondando(numerador: number, divisor: number): number {
  if (!Number.isSafeInteger(numerador) || numerador < 0) {
    throw new RangeError(`Numerador inválido: ${numerador}`);
  }
  if (!Number.isSafeInteger(divisor) || divisor <= 0) {
    throw new RangeError(`Divisor inválido: ${divisor}`);
  }
  const quociente = Math.trunc(numerador / divisor);
  const resto = numerador - quociente * divisor;
  return resto * 2 >= divisor ? quociente + 1 : quociente;
}

/** Multiplica inteiros conferindo que o resultado continua exato. */
export function multiplicar(a: number, b: number): number {
  const produto = a * b;
  if (!Number.isSafeInteger(produto)) {
    throw new RangeError(`Valor grande demais para calcular com exatidão: ${a} × ${b}`);
  }
  return produto;
}

/** Valor percentual em bps (700 = 7%) sobre uma base em centavos. */
export function aplicarBps(baseCentavos: number, bps: number): number {
  return dividirArredondando(multiplicar(baseCentavos, bps), 10_000);
}

/** Aplica desconto percentual inteiro (ex.: 10 = 10%). */
export function aplicarDesconto(valorCentavos: number, descontoPct: number): number {
  return dividirArredondando(multiplicar(valorCentavos, 100 - descontoPct), 100);
}

const formatoReais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/** Só para exibir: 24999 → "R$ 249,99". */
export function formatarReais(centavos: number): string {
  return formatoReais.format(centavos / 100);
}

const FORMATO_REAIS = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;

/**
 * Lê um valor em reais escrito como no Brasil e devolve centavos inteiros, sem conta com vírgula.
 * Aceita "R$ 77.829,00", "77.829", "77829,5" e "0,00". Ponto é milhar; vírgula é centavo.
 * Texto vazio, negativo ou fora do formato devolve null.
 */
export function lerReais(texto: string): number | null {
  const limpo = texto.replace(/R\$/i, "").replace(/[\s ]/g, "");
  const partes = FORMATO_REAIS.exec(limpo);
  if (!partes) return null;

  const reais = Number(partes[1].replace(/\./g, ""));
  const centavos = Number((partes[2] ?? "0").padEnd(2, "0"));
  const total = reais * 100 + centavos;
  return Number.isSafeInteger(total) ? total : null;
}
