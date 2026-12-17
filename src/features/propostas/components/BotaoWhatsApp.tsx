"use client";

import Button from "@mui/material/Button";
import WhatsApp from "@mui/icons-material/WhatsApp";

interface BotaoWhatsAppProps {
  href: string;
}

/**
 * "Falar no WhatsApp" da proposta. É componente do navegador de propósito: o ícone do MUI passado
 * como prop por um componente do servidor saía diferente no servidor e no navegador (erro de hidratação).
 * Aqui o servidor só manda o link, em texto.
 */
export default function BotaoWhatsApp({ href }: BotaoWhatsAppProps) {
  return (
    <Button
      variant="contained"
      size="large"
      startIcon={<WhatsApp />}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="w-full sm:w-auto"
    >
      Falar no WhatsApp
    </Button>
  );
}
