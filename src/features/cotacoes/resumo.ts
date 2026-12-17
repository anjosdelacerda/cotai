/*
 * Lê do retrato só o que as listas mostram. Função pura, usada pelo servidor.
 * A lista de planos do retrato chega como JSON: aqui se confere o formato antes de usar.
 */
import type { PlanoResumido } from "./types";

function ehObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

/**
 * Nome e mensalidade final do plano escolhido (com adicionais e cupom), a mesma que aparece na cotação.
 * null se não há plano escolhido ou se o retrato não tem esse plano.
 */
export function planoEscolhidoNoRetrato(planos: unknown, escolhido: string | null): PlanoResumido | null {
  if (escolhido === null || !Array.isArray(planos)) return null;
  const plano = planos.find((p) => ehObjeto(p) && p.id === escolhido);
  if (!ehObjeto(plano)) return null;
  const { nome, mensalidade_final_centavos: mensalidade } = plano;
  if (typeof nome !== "string" || typeof mensalidade !== "number" || !Number.isSafeInteger(mensalidade)) return null;
  return { nome, mensalidade_final_centavos: mensalidade };
}

/** Texto do JSON, ou null. */
export function textoOuNull(valor: unknown): string | null {
  return typeof valor === "string" ? valor : null;
}

/** Número inteiro do JSON, ou null. */
export function inteiroOuNull(valor: unknown): number | null {
  return typeof valor === "number" && Number.isSafeInteger(valor) ? valor : null;
}
