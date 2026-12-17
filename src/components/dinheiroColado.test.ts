import { describe, expect, it } from "vitest";
import { centavosDoColado } from "./dinheiroColado";

describe("centavosDoColado", () => {
  it.each([
    // Só dígitos: igual a digitar (os dígitos são centavos).
    ["7782900", 7_782_900],
    ["  7782900 ", 7_782_900],
    ["0", 0],
    ["000123", 123],
    // Os outros formatos dão o mesmo R$ 77.829,00.
    ["77.829,00", 7_782_900],
    ["R$ 77.829,00", 7_782_900],
    ["R$ 77.829,00", 7_782_900],
    ["77829,00", 7_782_900],
    ["77829.00", 7_782_900],
    ["77829.5", 7_782_950],
    ["77.829", 7_782_900],
    ["R$ 1.234.567,89", 123_456_789],
  ])("%j vira %i centavos", (texto, centavos) => {
    expect(centavosDoColado(texto)).toBe(centavos);
  });

  it.each(["", "abc", "77,829,00", "1.2.3", "77829.000", "1234567890123456"])("%j não dá para ler", (texto) => {
    expect(centavosDoColado(texto)).toBeNull();
  });
});
