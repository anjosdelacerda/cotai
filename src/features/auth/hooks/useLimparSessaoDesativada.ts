"use client";

import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { sessaoService } from "@/services/sessao.service";

/**
 * Quem tem login válido mas está com o acesso desativado chega em /entrar ainda com os cookies.
 * Este hook apaga a sessão uma vez, sem sair da tela, para não haver ida e volta.
 */
export function useLimparSessaoDesativada(desativado: boolean): void {
  const { mutate } = useMutation({ mutationFn: sessaoService.sair });
  const jaLimpou = useRef(false);

  useEffect(() => {
    if (!desativado || jaLimpou.current) return;
    jaLimpou.current = true;
    mutate();
  }, [desativado, mutate]);
}
