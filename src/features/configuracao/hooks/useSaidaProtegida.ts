"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

function enderecoDoClique(evento: MouseEvent): string | null {
  if (evento.defaultPrevented || evento.button !== 0) return null;
  if (evento.metaKey || evento.ctrlKey || evento.shiftKey || evento.altKey) return null;
  const link = evento.target instanceof Element ? evento.target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement) || link.target === "_blank" || link.hasAttribute("download")) return null;
  const url = new URL(link.href);
  if (url.origin !== window.location.origin) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function useSaidaProtegida(sujo: boolean) {
  const router = useRouter();
  const [destino, setDestino] = useState<string | null>(null);

  useEffect(() => {
    if (!sujo) return;
    const antesDeFechar = (evento: BeforeUnloadEvent) => evento.preventDefault();
    const aoClicar = (evento: MouseEvent) => {
      const endereco = enderecoDoClique(evento);
      if (endereco === null) return;
      evento.preventDefault();
      evento.stopPropagation();
      setDestino(endereco);
    };
    window.addEventListener("beforeunload", antesDeFechar);
    document.addEventListener("click", aoClicar, true);
    return () => {
      window.removeEventListener("beforeunload", antesDeFechar);
      document.removeEventListener("click", aoClicar, true);
    };
  }, [sujo]);

  return {
    destino,
    ficar: () => setDestino(null),
    sair: () => {
      if (destino !== null) router.push(destino);
      setDestino(null);
    },
  };
}
