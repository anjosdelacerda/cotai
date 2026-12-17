/* Textos curtos da proposta e das mensagens do WhatsApp. Funções puras. */
import { formatarData } from "@/features/cotacoes/formatos";
import { formatarNumeroCotacao } from "@/features/cotacoes/retrato";

/** Código público: 64 caracteres hexadecimais. Conferido antes de ir ao banco. */
export function codigoValido(codigo: string): boolean {
  return /^[0-9a-f]{64}$/.test(codigo);
}

export function caminhoDaProposta(codigo: string): string {
  return `/proposta/${codigo}`;
}

/** Mensagem do cliente para o vendedor, aberta pela proposta. */
export function mensagemParaOVendedor(numero: number): string {
  return `Olá! Quero falar sobre a proposta nº ${formatarNumeroCotacao(numero)}.`;
}

export interface DadosDaMensagemAoCliente {
  nomeDoCliente: string;
  veiculo: string;
  link: string;
  /** AAAA-MM-DD. */
  validaAte: string | null;
}

/** Mensagem do vendedor para o cliente: nome, veículo, link e validade. */
export function mensagemParaOCliente({ nomeDoCliente, veiculo, link, validaAte }: DadosDaMensagemAoCliente): string {
  const linhas = [`Olá, ${nomeDoCliente}! Segue a proposta para o ${veiculo}:`, link];
  if (validaAte) linhas.push(`Válida até ${formatarData(validaAte)}.`);
  return linhas.join("\n");
}
