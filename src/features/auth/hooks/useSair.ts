"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ErroApi } from "@/services/http";
import { sessaoService } from "@/services/sessao.service";

/**
 * Sai, limpa todo o cache do React Query e troca a página por /entrar com replace:
 * a página do painel sai do histórico e o navegador recarrega tudo do zero.
 */
export function useSair() {
  const clienteConsultas = useQueryClient();

  return useMutation<void, ErroApi>({
    mutationFn: sessaoService.sair,
    onSuccess: () => {
      clienteConsultas.clear();
      window.location.replace("/entrar");
    },
  });
}
