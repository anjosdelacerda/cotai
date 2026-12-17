import { describe, expect, it } from "vitest";
import { formatarDataHoraCurta } from "./formatos";

describe("formatarDataHoraCurta", () => {
  it("dia, mês e hora de São Paulo, sem o ano", () => {
    expect(formatarDataHoraCurta("2026-12-17T11:09:00Z")).toBe("17/12, 08:09");
  });

  it("22h em São Paulo ainda é o mesmo dia lá (em UTC já é o seguinte)", () => {
    expect(formatarDataHoraCurta("2026-12-18T01:00:00Z")).toBe("17/12, 22:00");
  });
});
