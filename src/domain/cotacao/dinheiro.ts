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

export function multiplicar(a: number, b: number): number {
  const produto = a * b;
  if (!Number.isSafeInteger(produto)) {
    throw new RangeError(`Valor grande demais para calcular com exatidão: ${a} × ${b}`);
  }
  return produto;
}

export function aplicarBps(baseCentavos: number, bps: number): number {
  return dividirArredondando(multiplicar(baseCentavos, bps), 10_000);
}

export function aplicarDesconto(valorCentavos: number, descontoPct: number): number {
  return dividirArredondando(multiplicar(valorCentavos, 100 - descontoPct), 100);
}

const formatoReais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatarReais(centavos: number): string {
  return formatoReais.format(centavos / 100);
}

const FORMATO_REAIS = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/;

export function lerReais(texto: string): number | null {
  const limpo = texto.replace(/R\$/i, "").replace(/[\s ]/g, "");
  const partes = FORMATO_REAIS.exec(limpo);
  if (!partes) return null;

  const reais = Number(partes[1].replace(/\./g, ""));
  const centavos = Number((partes[2] ?? "0").padEnd(2, "0"));
  const total = reais * 100 + centavos;
  return Number.isSafeInteger(total) ? total : null;
}
