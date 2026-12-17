import { describe, expect, it } from "vitest";
import { deveVoltarAosAjustesIniciais, type SituacaoDosAjustesLembrados } from "./ajustesLembrados";

const ERRO_COM_LEMBRADOS: SituacaoDosAjustesLembrados = {
  mudouNaTela: false,
  vieramDaUltima: true,
  placeholder: false,
  buscando: false,
  status: "erro",
};

describe("deveVoltarAosAjustesIniciais", () => {
  it("volta quando o cálculo com os ajustes lembrados dá erro", () => {
    expect(deveVoltarAosAjustesIniciais(ERRO_COM_LEMBRADOS)).toBe(true);
  });

  it("não volta depois que a pessoa mudou algo na tela", () => {
    expect(deveVoltarAosAjustesIniciais({ ...ERRO_COM_LEMBRADOS, mudouNaTela: true })).toBe(false);
  });

  it("não volta quando os ajustes já são os iniciais", () => {
    expect(deveVoltarAosAjustesIniciais({ ...ERRO_COM_LEMBRADOS, vieramDaUltima: false })).toBe(false);
  });

  it("espera o resultado de verdade", () => {
    expect(deveVoltarAosAjustesIniciais({ ...ERRO_COM_LEMBRADOS, placeholder: true })).toBe(false);
    expect(deveVoltarAosAjustesIniciais({ ...ERRO_COM_LEMBRADOS, buscando: true })).toBe(false);
    expect(deveVoltarAosAjustesIniciais({ ...ERRO_COM_LEMBRADOS, status: undefined })).toBe(false);
  });

  it("não trata ok nem fora da tabela como erro", () => {
    expect(deveVoltarAosAjustesIniciais({ ...ERRO_COM_LEMBRADOS, status: "ok" })).toBe(false);
    expect(deveVoltarAosAjustesIniciais({ ...ERRO_COM_LEMBRADOS, status: "fora_da_tabela" })).toBe(false);
  });
});
