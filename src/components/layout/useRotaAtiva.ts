"use client";

import { usePathname } from "next/navigation";

export function useRotaAtiva(): (href: string) => boolean {
  const caminho = usePathname();
  return (href: string) => caminho === href || caminho.startsWith(`${href}/`);
}
