import { describe, expect, it } from "vitest";
import { periodosEmSaoPaulo } from "./periodos";

describe("periodosEmSaoPaulo", () => {
  it("22h em São Paulo ainda é hoje lá, mesmo já sendo amanhã em UTC", () => {
    // 17/12 01:00 UTC = 16/12 22:00 em São Paulo.
    const p = periodosEmSaoPaulo(new Date("2026-12-17T01:00:00Z"));
    expect(p.data).toBe("2026-12-16");
    expect(p.hoje).toEqual({ de: "2026-12-16T03:00:00.000Z", ate: "2026-12-17T03:00:00.000Z" });
  });

  it("uma venda às 22h de hoje cai dentro de hoje", () => {
    const p = periodosEmSaoPaulo(new Date("2026-12-16T15:00:00Z"));
    const venda = "2026-12-17T01:00:00.000Z"; // 22h de 16/12 em São Paulo
    expect(venda >= p.hoje.de && venda < p.hoje.ate).toBe(true);
  });

  it("logo depois da meia-noite em São Paulo já é o dia seguinte", () => {
    const p = periodosEmSaoPaulo(new Date("2026-12-17T03:00:00Z"));
    expect(p.data).toBe("2026-12-17");
    expect(p.hoje.de).toBe("2026-12-17T03:00:00.000Z");
  });

  it("o mês vai do dia 1 à meia-noite até o dia 1 do mês seguinte", () => {
    const p = periodosEmSaoPaulo(new Date("2026-12-17T12:00:00Z"));
    expect(p.mes).toEqual({ de: "2026-12-01T03:00:00.000Z", ate: "2027-01-01T03:00:00.000Z" });
  });

  it("no último dia do mês, às 23h, ainda é esse mês (em UTC já é o seguinte)", () => {
    const p = periodosEmSaoPaulo(new Date("2027-01-01T02:00:00Z"));
    expect(p.data).toBe("2026-12-31");
    expect(p.hoje).toEqual({ de: "2026-12-31T03:00:00.000Z", ate: "2027-01-01T03:00:00.000Z" });
    expect(p.mes.ate).toBe("2027-01-01T03:00:00.000Z");
  });

  it("fevereiro tem o tamanho certo", () => {
    const p = periodosEmSaoPaulo(new Date("2028-02-29T12:00:00Z"));
    expect(p.mes).toEqual({ de: "2028-02-01T03:00:00.000Z", ate: "2028-03-01T03:00:00.000Z" });
  });

  it("em época de horário de verão antigo, usa o deslocamento daquela data", () => {
    // 15/01/2018: São Paulo estava em -02:00.
    const p = periodosEmSaoPaulo(new Date("2018-01-15T12:00:00Z"));
    expect(p.hoje.de).toBe("2018-01-15T02:00:00.000Z");
  });
});
