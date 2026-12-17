"use client";

import Button from "@mui/material/Button";
import WhatsApp from "@mui/icons-material/WhatsApp";

interface BotaoWhatsAppProps {
  href: string;
}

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
