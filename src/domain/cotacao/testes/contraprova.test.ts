import { describe, expect, it } from "vitest";
import { cotar } from "../cotar";
import type { EntradaCotacao } from "../tipos";
import { diferencasCompletas, divergencias } from "./conferir";
import { casosContraprova, conferirContraprova } from "./contraprova.casos";
import { catalogoReal } from "./dadosReais";

/* Os casos ficam em contraprova.casos.ts, compartilhados com o script banco:conferir. */

const cotarComJson = (entrada: EntradaCotacao) => cotar(entrada, catalogoReal);

describe("B. contraprova", () => {
  it("tem os 25 casos", () => {
    expect(casosContraprova).toHaveLength(25);
  });

  it.each(casosContraprova.map((c) => [c.nome, c] as const))("%s", async (_nome, caso) => {
    expect(await conferirContraprova(caso, cotarComJson)).toEqual([]);
  });

  it("a conferência acusa valor errado (prova de que o comparador não aprova tudo)", async () => {
    const [primeiro] = casosContraprova;
    const errado = {
      ...primeiro,
      esperado: { ...primeiro.esperado, mensalidades: { essencial: 1, principal: 13806 } },
    };
    expect(await conferirContraprova(errado, cotarComJson)).toEqual([
      "mensalidades.essencial: esperado 1, veio 9596",
    ]);
  });

  it("o comparador segue a regra do toMatchObject e a igualdade completa", () => {
    expect(divergencias({ a: 1, b: [{ c: 2, d: 3 }] }, { b: [{ c: 2 }] })).toEqual([]);
    expect(divergencias({ b: [1, 2] }, { b: [1] })).toHaveLength(1);
    expect(diferencasCompletas({ a: 1, b: 2 }, { a: 1 })).toHaveLength(1);
    expect(diferencasCompletas({ a: 1 }, { a: 1 })).toEqual([]);
  });
});
