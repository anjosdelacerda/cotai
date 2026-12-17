import { describe, expect, it } from "vitest";
import { situacaoDaValidade, textoDaValidade } from "./validade";

describe("validade da cotação", () => {
  it("no próprio dia da validade ainda é válida", () => {
    expect(situacaoDaValidade("2026-12-21", "2026-12-21")).toBe("valida");
    expect(textoDaValidade("2026-12-21", "2026-12-21")).toBe("Válida até 21/12");
  });

  it("no dia seguinte, vencida", () => {
    expect(situacaoDaValidade("2026-12-21", "2026-12-22")).toBe("vencida");
    expect(textoDaValidade("2026-12-21", "2026-12-22")).toBe("Vencida");
  });

  it("virada de ano", () => {
    expect(situacaoDaValidade("2027-01-02", "2026-12-31")).toBe("valida");
    expect(situacaoDaValidade("2026-12-31", "2027-01-01")).toBe("vencida");
  });

  it("fora da tabela não tem validade", () => {
    expect(situacaoDaValidade(null, "2026-12-21")).toBe("sem_validade");
    expect(textoDaValidade(null, "2026-12-21")).toBeNull();
  });
});
