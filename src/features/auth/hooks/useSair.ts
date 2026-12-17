"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ErroApi } from "@/services/http";
import { sessaoService } from "@/services/sessao.service";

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
