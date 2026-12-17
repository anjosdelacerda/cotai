import { describe, expect, it } from "vitest";
import { cotar } from "../cotar";
import { catalogoReal, dados } from "./dadosReais";

describe("A. casos de conferência do dados.json", () => {
  const casos = dados.casos_de_conferencia.casos;

  it("tem os 10 casos", () => {
    expect(casos).toHaveLength(10);
  });

  it.each(casos.map((c) => [`${c.id} — ${c.titulo}`, c] as const))("%s", (_nome, caso) => {
    const resultado = cotar(caso.entrada, catalogoReal);
    // toMatchObject confere todos os campos de "esperado", e listas com o mesmo tamanho.
    expect(resultado).toMatchObject(caso.esperado);
  });
});
