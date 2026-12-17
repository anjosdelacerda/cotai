export function numeroParaWhatsApp(texto: string): string | null {
  const digitos = texto.replace(/\D/g, "");
  if (digitos.length === 10 || digitos.length === 11) return `55${digitos}`;
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith("55")) return digitos;
  return null;
}

export function linkDoWhatsApp(numero: string, mensagem: string): string | null {
  const destino = numeroParaWhatsApp(numero);
  if (destino === null) return null;
  return `https://wa.me/${destino}?text=${encodeURIComponent(mensagem)}`;
}
