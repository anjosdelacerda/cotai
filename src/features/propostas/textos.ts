import { formatarData } from "@/features/cotacoes/formatos";
import { formatarNumeroCotacao } from "@/features/cotacoes/retrato";

export function codigoValido(codigo: string): boolean {
  return /^[0-9a-f]{64}$/.test(codigo);
}

export function caminhoDaProposta(codigo: string): string {
  return `/proposta/${codigo}`;
}

export function mensagemParaOVendedor(numero: number): string {
  return `Olá! Quero falar sobre a proposta nº ${formatarNumeroCotacao(numero)}.`;
}

export interface DadosDaMensagemAoCliente {
  nomeDoCliente: string;
  veiculo: string;
  link: string;
  validaAte: string | null;
}

export function mensagemParaOCliente({ nomeDoCliente, veiculo, link, validaAte }: DadosDaMensagemAoCliente): string {
  const linhas = [`Olá, ${nomeDoCliente}! Segue a proposta para o ${veiculo}:`, link];
  if (validaAte) linhas.push(`Válida até ${formatarData(validaAte)}.`);
  return linhas.join("\n");
}
