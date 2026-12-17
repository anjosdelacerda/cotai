import { describe, expect, it } from "vitest";
import { dataEmSaoPaulo, dataValida, somarDias } from "../datas";
import {
  aplicarBps,
  aplicarDesconto,
  dividirArredondando,
  formatarReais,
  lerReais,
} from "../dinheiro";
import { normalizar } from "../normalizar";

describe("D. dinheiro, datas e normalizar", () => {
  describe("normalizar (R7)", () => {
    it('"VW - VolksWagen" vira VWVOLKSWAGEN', () => {
      expect(normalizar("VW - VolksWagen")).toBe("VWVOLKSWAGEN");
    });

    it('"Toro Freedom 2.0 16V" vira TOROFREEDOM2016V', () => {
      expect(normalizar("Toro Freedom 2.0 16V")).toBe("TOROFREEDOM2016V");
    });

    it("tira acento", () => {
      expect(normalizar("Citroën Ação")).toBe("CITROENACAO");
    });
  });

  describe("dinheiro", () => {
    it("R15: 7% de R$ 77.829,00 = R$ 5.448,03", () => {
      expect(aplicarBps(7782900, 700)).toBe(544803);
    });

    it("R17: 7% de R$ 25.801,50 = 1.806,105 → R$ 1.806,11", () => {
      expect(aplicarBps(2580150, 700)).toBe(180611);
    });

    it("R22: 10% em R$ 264,67 = 238,203 → R$ 238,20", () => {
      expect(aplicarDesconto(26467, 10)).toBe(23820);
    });

    it("meio centavo exato sobe; abaixo do meio não sobe", () => {
      expect(dividirArredondando(5, 2)).toBe(3);
      expect(dividirArredondando(149, 100)).toBe(1);
      expect(dividirArredondando(150, 100)).toBe(2);
    });

    it("recusa conta que não é inteira", () => {
      expect(() => dividirArredondando(1.5, 2)).toThrow(RangeError);
      expect(() => dividirArredondando(1, 0)).toThrow(RangeError);
    });

    it("formata em reais só para exibir", () => {
      expect(formatarReais(180611).replace(/\s/g, " ")).toBe("R$ 1.806,11");
    });
  });

  describe("lerReais", () => {
    it.each([
      ["R$ 77.829,00", 7782900],
      ["R$ 82.435,00", 8243500],
      ["R$\u00a01.806,11", 180611],
      ["77.829", 7782900],
      ["77829,5", 7782950],
      ["0,00", 0],
      ["0", 0],
      ["  R$ 150.000,00  ", 15000000],
      ["1.234.567,89", 123456789],
    ])("%s vira %i centavos", (texto, centavos) => {
      expect(lerReais(texto)).toBe(centavos);
    });

    it.each([[""], ["R$"], ["-10,00"], ["10,001"], ["1.23,00"], ["abc"], ["10.00.000"], ["1,2,3"]])(
      "%s não é valor",
      (texto) => {
        expect(lerReais(texto)).toBeNull();
      },
    );

    it("lê o que formatarReais escreve", () => {
      expect(lerReais(formatarReais(258015))).toBe(258015);
      expect(lerReais(formatarReais(0))).toBe(0);
    });
  });

  describe("datas", () => {
    it("2026-12-18T01:00:00Z em São Paulo é 2026-12-17", () => {
      expect(dataEmSaoPaulo(new Date("2026-12-18T01:00:00Z"))).toBe("2026-12-17");
    });

    it("somar 7 dias virando o mês e o ano", () => {
      expect(somarDias("2026-12-28", 7)).toBe("2027-01-04");
    });

    it("somar 7 dias virando o mês", () => {
      expect(somarDias("2026-09-25", 7)).toBe("2026-10-02");
    });

    it("confere se a data existe no calendário", () => {
      expect(dataValida("2028-02-29")).toBe(true);
      expect(dataValida("2026-02-29")).toBe(false);
      expect(dataValida("2026-13-01")).toBe(false);
      expect(dataValida("2026-1-01")).toBe(false);
    });
  });
});
