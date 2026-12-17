/*
 * Link do WhatsApp (wa.me). Função pura, a única que monta esse link no app:
 * na proposta (cliente fala com o vendedor) e na cotação (vendedor manda ao cliente).
 */

/**
 * Número no formato do WhatsApp: só dígitos, com o 55 do Brasil.
 * - 10 ou 11 dígitos (DDD + número): ganha o 55 na frente. Vale também para DDD 55 (RS),
 *   como "55999998888", que vira "5555999998888".
 * - 12 ou 13 dígitos começando por 55: já tem o código do país, fica como está.
 * - Qualquer outro: null (não dá para montar o link).
 */
export function numeroParaWhatsApp(texto: string): string | null {
  const digitos = texto.replace(/\D/g, "");
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) return digitos;
  return null;
}

/** "https://wa.me/5511999998888?text=..." ou null quando o número não serve. */
export function linkDoWhatsApp(numero: string, mensagem: string): string | null {
  const destino = numeroParaWhatsApp(numero);
  if (destino === null) return null;
  return `https://wa.me/${destino}?text=${encodeURIComponent(mensagem)}`;
}
