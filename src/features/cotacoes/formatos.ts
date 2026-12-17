/* Textos de exibição da cotação. Dinheiro é sempre por dinheiro.ts; aqui só datas, percentuais e avisos. */
import { formatarReais } from "@/domain/cotacao/dinheiro";
import type { MotivoForaDaTabela } from "@/domain/cotacao/tipos";

const percentual = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

/** 700 bps → "7%"; 750 → "7,5%". Só para exibir. */
export function formatarPercentual(bps: number): string {
  return `${percentual.format(bps / 100)}%`;
}

/** Preço de um adicional: "+ R$ 50,00", ou "Sem custo" quando é zero. */
export function formatarPrecoAdicional(centavos: number): string {
  return centavos === 0 ? "Sem custo" : `+ ${formatarReais(centavos)}`;
}

/** "2026-12-21" → "21/12/2026". */
export function formatarData(data: string): string {
  const [ano, mes, dia] = data.split("-");
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : data;
}

const dataHoraSaoPaulo = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Instante gravado no banco mostrado na hora de São Paulo: "14/12/2026, 10:32". */
export function formatarDataHora(iso: string): string {
  return dataHoraSaoPaulo.format(new Date(iso));
}

const dataHoraCurtaSaoPaulo = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

/** O mesmo, curto, para listas: "17/12, 08:09". */
export function formatarDataHoraCurta(iso: string): string {
  return dataHoraCurtaSaoPaulo.format(new Date(iso));
}

/** O que conferir quando o veículo fica fora da tabela. */
export const O_QUE_FAZER: Record<MotivoForaDaTabela, string> = {
  nao_coberto:
    "Confira se a marca e o modelo estão escritos como na FIPE. Se estiverem certos, este veículo não é aceito hoje.",
  ano_nao_coberto: "Confira o ano do modelo. Se estiver certo, o veículo é mais antigo do que o aceito.",
  sem_faixa: "Esta categoria ainda não tem preço nesta tabela.",
  acima_do_teto: "Confira o valor FIPE. Se estiver certo, não há plano para esse valor.",
};

/** Só na negociação, que grava: na simulação não há o que registrar. */
export const GERAR_PARA_REGISTRAR = "Gere a cotação para deixar registrado.";

export const TITULO_DO_MOTIVO: Record<MotivoForaDaTabela, string> = {
  nao_coberto: "Veículo não aceito",
  ano_nao_coberto: "Ano abaixo do aceito",
  sem_faixa: "Sem preço para esta categoria",
  acima_do_teto: "Valor FIPE acima do teto",
};
