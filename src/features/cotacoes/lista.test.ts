import { describe, expect, it } from "vitest";
import { filtrarCotacoes, paginaDaLista, POR_PAGINA, totalDePaginas } from "./lista";
import type { CotacaoNaLista } from "./types";

function cotacao(numero: number, parcial: Partial<CotacaoNaLista> = {}): CotacaoNaLista {
  return {
    id: `c${numero}`,
    numero,
    criada_em: "2026-12-17T12:00:00Z",
    negociacao_id: "n1",
    status: "ok",
    motivo: null,
    valida_ate: "2026-12-24",
    cliente: { nome: "Maria Souza" },
    veiculo: { marca: "Hyundai", modelo: "Creta 1.6", ano_modelo: 2022 },
    plano: null,
    cotado_por: null,
    codigo_publico: String(numero).padStart(64, "0"),
    ...parcial,
  };
}

const LISTA = [
  cotacao(13, { cliente: { nome: "José Araújo" }, veiculo: { marca: "Mercedes-Benz", modelo: "CLA-200 Urban", ano_modelo: 2016 } }),
  cotacao(12, { status: "fora_da_tabela", motivo: "acima_do_teto" }),
  cotacao(3, { veiculo: { marca: "BMW", modelo: "320i", ano_modelo: 2020 } }),
];

describe("filtrarCotacoes", () => {
  it.each(["3", "000003", " 3 ", "Nº 000003", "nº 3", "n 3", "N° 3", "nº3"])("%j acha a cotação 3 primeiro", (busca) => {
    expect(filtrarCotacoes(LISTA, busca, "todas")[0]?.numero).toBe(3);
  });

  it("busca pelo cliente sem acento e pelo veículo sem traço", () => {
    expect(filtrarCotacoes(LISTA, "jose araujo", "todas").map((c) => c.numero)).toEqual([13]);
    expect(filtrarCotacoes(LISTA, "cla 200", "todas").map((c) => c.numero)).toEqual([13]);
  });

  it("filtra por situação", () => {
    expect(filtrarCotacoes(LISTA, "", "fora_da_tabela").map((c) => c.numero)).toEqual([12]);
    expect(filtrarCotacoes(LISTA, "", "ok").map((c) => c.numero)).toEqual([13, 3]);
    expect(filtrarCotacoes(LISTA, "", "todas")).toHaveLength(3);
  });

  it("busca e filtro juntos", () => {
    expect(filtrarCotacoes(LISTA, "maria", "ok").map((c) => c.numero)).toEqual([3]);
  });
});

describe("páginas", () => {
  const muitas = Array.from({ length: POR_PAGINA * 2 + 1 }, (_, i) => i);

  it(`${POR_PAGINA} por página`, () => {
    expect(totalDePaginas(muitas.length)).toBe(3);
    expect(paginaDaLista(muitas, 1).itens).toHaveLength(POR_PAGINA);
    expect(paginaDaLista(muitas, 3).itens).toEqual([POR_PAGINA * 2]);
  });

  it("página que passou do fim vai para a última; lista vazia tem 1 página", () => {
    expect(paginaDaLista(muitas, 9).pagina).toBe(3);
    expect(paginaDaLista([], 2)).toEqual({ itens: [], pagina: 1 });
  });
});
