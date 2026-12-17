"use client";

import { usePathname } from "next/navigation";

/** Diz se um link do menu corresponde à página atual (ou a uma página dentro dele). */
export function useRotaAtiva(): (href: string) => boolean {
  const caminho = usePathname();
  return (href: string) => caminho === href || caminho.startsWith(`${href}/`);
}
