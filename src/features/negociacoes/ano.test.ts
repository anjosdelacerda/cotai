import { describe, expect, it } from "vitest";
import { anoDoItem, decidirAno, filtrarAnos } from "./ano";

const ANOS = [
  { code: "32000-1", name: "32000 Gasolina" },
  { code: "2026-1", name: "2026 Gasolina" },
  { code: "2021-1", name: "2021 Gasolina" },
  { code: "2021-3", name: "2021 Diesel" },
  { code: "2019-1", name: "2019 Gasolina" },
];

describe("anoDoItem", () => {
  it("Zero km vira o ano atual", () => {
    expect(anoDoItem({ code: "32000-1", name: "32000 Gasolina" }, "2026")).toBe("2026");
    expect(anoDoItem({ code: "2019-1", name: "2019 Gasolina" }, "2026")).toBe("2019");
  });
});

describe("filtrarAnos", () => {
  it("mostra tudo sem texto", () => {
    expect(filtrarAnos(ANOS, "", "2026")).toHaveLength(5);
  });

  it("filtra pelo começo do ano digitado", () => {
    expect(filtrarAnos(ANOS, "202", "2026").map((a) => a.code)).toEqual(["32000-1", "2026-1", "2021-1", "2021-3"]);
    expect(filtrarAnos(ANOS, "2019", "2026").map((a) => a.code)).toEqual(["2019-1"]);
    expect(filtrarAnos(ANOS, "1999", "2026")).toEqual([]);
  });
});

describe("decidirAno", () => {
  it("ano completo que aparece uma vez é escolhido", () => {
    expect(decidirAno("2019", ANOS, "2026")).toEqual({ tipo: "escolher", item: ANOS[4] });
  });

  it("ano com mais de um combustível pede escolha na lista", () => {
    expect(decidirAno("2021", ANOS, "2026")).toEqual({ tipo: "varias" });
  });

  it("Zero km e o ano atual juntos pedem escolha na lista", () => {
    expect(decidirAno("2026", ANOS, "2026")).toEqual({ tipo: "varias" });
  });

  it.each(["", "20", "201", "1999"])("%j não escolhe nada", (texto) => {
    expect(decidirAno(texto, ANOS, "2026")).toEqual({ tipo: "nenhuma" });
  });

  it("sem lista da FIPE não escolhe nada", () => {
    expect(decidirAno("2019", undefined, "2026")).toEqual({ tipo: "nenhuma" });
  });
});
