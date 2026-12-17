"use client";

import { useEffect, useRef } from "react";
import { useMutation } from "@tanstack/react-query";
import { sessaoService } from "@/services/sessao.service";

export function useLimparSessaoDesativada(desativado: boolean): void {
  const { mutate } = useMutation({ mutationFn: sessaoService.sair });
  const jaLimpou = useRef(false);

  useEffect(() => {
    if (!desativado || jaLimpou.current) return;
    jaLimpou.current = true;
    mutate();
  }, [desativado, mutate]);
}
