/*
 * "Hoje" e "este mês" no fuso de São Paulo, como instantes (ISO, em UTC) para filtrar no banco.
 * O fuso vem do Intl, sem deslocamento fixo no código. Função pura, usada no servidor e nos scripts.
 */
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";

const FUSO = "America/Sao_Paulo";

/** Intervalo [de, ate): de entra, ate não. */
export interface Periodo {
  de: string;
  ate: string;
}

export interface PeriodosEmSaoPaulo {
  /** O dia de hoje em São Paulo, AAAA-MM-DD. */
  data: string;
  hoje: Periodo;
  mes: Periodo;
}

const formatoDoDeslocamento = new Intl.DateTimeFormat("en-US", { timeZone: FUSO, timeZoneName: "longOffset" });

/** Minutos de diferença entre São Paulo e UTC naquele instante ("GMT-03:00" → -180). */
function deslocamentoEmMinutos(instante: Date): number {
  const nome = formatoDoDeslocamento.formatToParts(instante).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const partes = /GMT([+-])(\d{1,2})(?::?(\d{2}))?/.exec(nome);
  if (!partes) return 0;
  const minutos = Number(partes[2]) * 60 + Number(partes[3] ?? "0");
  return partes[1] === "-" ? -minutos : minutos;
}

/** A meia-noite de AAAA-MM-DD em São Paulo, como instante. */
function meiaNoiteEmSaoPaulo(ano: number, mes: number, dia: number): Date {
  const comoUtc = Date.UTC(ano, mes - 1, dia);
  // Duas voltas: o deslocamento é o do próprio instante procurado (vale mesmo em época de horário de verão).
  let instante = comoUtc - deslocamentoEmMinutos(new Date(comoUtc)) * 60_000;
  instante = comoUtc - deslocamentoEmMinutos(new Date(instante)) * 60_000;
  return new Date(instante);
}

export function periodosEmSaoPaulo(agora: Date): PeriodosEmSaoPaulo {
  const data = dataEmSaoPaulo(agora);
  const [ano, mes, dia] = data.split("-").map(Number);
  return {
    data,
    hoje: {
      de: meiaNoiteEmSaoPaulo(ano, mes, dia).toISOString(),
      ate: meiaNoiteEmSaoPaulo(ano, mes, dia + 1).toISOString(),
    },
    mes: {
      de: meiaNoiteEmSaoPaulo(ano, mes, 1).toISOString(),
      ate: meiaNoiteEmSaoPaulo(ano, mes + 1, 1).toISOString(),
    },
  };
}
