import { describe, expect, it } from "vitest";
import {
  anoDoModeloValido,
  anoMaximoDoModelo,
  celularValido,
  digitosDoCelular,
  formatarPlaca,
  mascararCelular,
  normalizarPlaca,
  placaValida,
} from "./campos";

describe("celular", () => {
  it.each([
    ["", ""],
    ["1", "(1"],
    ["11", "(11"],
    ["119", "(11) 9"],
    ["119876", "(11) 9876"],
    ["1198765", "(11) 9876-5"],
    ["1133334444", "(11) 3333-4444"],
    ["11987654321", "(11) 98765-4321"],
    ["119876543210", "(11) 98765-4321"],
    ["+55 (11) 98765-4321", "(11) 98765-4321"],
  ])("máscara de %s é %s", (entrada, esperado) => {
    expect(mascararCelular(entrada)).toBe(esperado);
  });

  it("guarda só os dígitos, sem o 55", () => {
    expect(digitosDoCelular("(11) 98765-4321")).toBe("11987654321");
    expect(digitosDoCelular("+55 11 98765-4321")).toBe("11987654321");
    expect(digitosDoCelular("5511987654321")).toBe("11987654321");
  });

  it.each([["(11) 98765-4321"], ["(21) 3333-4444"], ["(81) 2222-3333"], ["5511987654321"]])(
    "%s é válido",
    (numero) => {
      expect(celularValido(numero)).toBe(true);
    },
  );

  it.each([["(11) 8765-432"], ["(01) 98765-4321"], ["(11) 88765-4321"], ["(11) 9876-5432"], [""], ["abc"]])(
    "%s não é válido",
    (numero) => {
      expect(celularValido(numero)).toBe(false);
    },
  );
});

describe("placa", () => {
  it("normaliza", () => {
    expect(normalizarPlaca("abc-1234")).toBe("ABC1234");
    expect(normalizarPlaca(" abc 1d23 ")).toBe("ABC1D23");
  });

  it.each([["ABC1234"], ["abc-1234"], ["ABC1D23"], ["abc1d23"]])("%s é válida", (placa) => {
    expect(placaValida(placa)).toBe(true);
  });

  it.each([["AB1234"], ["ABCD123"], ["ABC12D3"], ["1BC1234"], [""], ["ABC123"]])("%s não é válida", (placa) => {
    expect(placaValida(placa)).toBe(false);
  });

  it("exibe o formato antigo com traço e o Mercosul sem", () => {
    expect(formatarPlaca("abc1234")).toBe("ABC-1234");
    expect(formatarPlaca("abc1d23")).toBe("ABC1D23");
  });
});

describe("ano do modelo", () => {
  it("o máximo é o próximo ano pela data de São Paulo", () => {
    expect(anoMaximoDoModelo(new Date("2027-01-01T02:30:00Z"))).toBe(2027);
    expect(anoMaximoDoModelo(new Date("2027-01-01T03:00:00Z"))).toBe(2028);
  });

  it("aceita de 1900 até o próximo ano", () => {
    const agora = new Date("2026-06-15T12:00:00Z");
    expect(anoDoModeloValido(1900, agora)).toBe(true);
    expect(anoDoModeloValido(2027, agora)).toBe(true);
    expect(anoDoModeloValido(2028, agora)).toBe(false);
    expect(anoDoModeloValido(1899, agora)).toBe(false);
    expect(anoDoModeloValido(2020.5, agora)).toBe(false);
  });
});
