import { dataEmSaoPaulo } from "@/domain/cotacao/datas";

const FUSO = "America/Sao_Paulo";

export interface Periodo {
  de: string;
  ate: string;
}

export interface PeriodosEmSaoPaulo {
  data: string;
  hoje: Periodo;
  mes: Periodo;
}

const formatoDoDeslocamento = new Intl.DateTimeFormat("en-US", { timeZone: FUSO, timeZoneName: "longOffset" });

function deslocamentoEmMinutos(instante: Date): number {
  const nome = formatoDoDeslocamento.formatToParts(instante).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const partes = /GMT([+-])(\d{1,2})(?::?(\d{2}))?/.exec(nome);
  if (!partes) return 0;
  const minutos = Number(partes[2]) * 60 + Number(partes[3] ?? "0");
  return partes[1] === "-" ? -minutos : minutos;
}

function meiaNoiteEmSaoPaulo(ano: number, mes: number, dia: number): Date {
  const comoUtc = Date.UTC(ano, mes - 1, dia);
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
