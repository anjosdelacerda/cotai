"use client";

import { useEffect } from "react";

/**
 * Se o navegador mostrar o painel guardado no cache de voltar/avançar (botão Voltar depois de sair),
 * recarrega: o servidor confere a sessão de novo e manda para /entrar.
 */
export default function VigiaVoltar() {
  useEffect(() => {
    const aoMostrar = (evento: PageTransitionEvent) => {
      if (evento.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", aoMostrar);
    return () => window.removeEventListener("pageshow", aoMostrar);
  }, []);
  return null;
}
