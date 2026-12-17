import { describe, expect, it } from "vitest";
import { cotar } from "@/domain/cotacao/cotar";
import { catalogoReal } from "@/domain/cotacao/testes/dadosReais";
import type { EntradaCotacao, ResultadoForaDaTabela, ResultadoOk } from "@/domain/cotacao/tipos";
import { ajustesDoRetrato } from "./ajustesDoRetrato";
import { montarRetrato } from "./retrato";
import { AJUSTES_INICIAIS, type RetratoCotacao, type VeiculoParaCalculo } from "./types";

const atual: VeiculoParaCalculo = {
  base: "ligados-internos",
  uf: "SP",
  tipo: "carro",
  marca: "Renault",
  modelo: "Clio Authentique Hi-Flex 1.0 16V 5p",
  ano_modelo: 2006,
  valor_fipe_centavos: 2580150,
};

function retratoCom(ajustes: Partial<EntradaCotacao>, veiculo: Partial<VeiculoParaCalculo> = {}): RetratoCotacao {
  const entrada: EntradaCotacao = { data: "2026-12-14", ...atual, ...veiculo, ...ajustes };
  const resultado = cotar(entrada, catalogoReal) as ResultadoOk | ResultadoForaDaTabela;
  return montarRetrato({
    resultado,
    catalogo: catalogoReal,
    data: entrada.data,
    cliente: { nome: "Cliente Teste", celular: "11900000000", email: null },
    veiculo: {
      tipo: entrada.tipo,
      marca: entrada.marca,
      modelo: entrada.modelo,
      ano_modelo: entrada.ano_modelo ?? null,
      valor_fipe_centavos: entrada.valor_fipe_centavos,
      uf: entrada.uf ?? null,
      placa: null,
    },
    base: { id: entrada.base, nome: "Base" },
    cotadoPor: { id: "u1", nome: "Vendedor" },
  });
}

describe("ajustes reaproveitados da última cotação", () => {
  it("devolve plano, adicionais, cupom e adesão combinada do retrato", () => {
    const ajustes = {
      plano: "essencial",
      adicionais: { essencial: ["vidros_75"] },
      adesoes: { essencial: 0 },
      cupom_pct: 15,
    };
    expect(ajustesDoRetrato(retratoCom(ajustes), atual)).toEqual(ajustes);
  });

  it("sem ajustes na cotação, devolve os ajustes iniciais", () => {
    expect(ajustesDoRetrato(retratoCom({}), atual)).toEqual(AJUSTES_INICIAIS);
  });

  it("adesão combinada igual à da tabela não entra", () => {
    const semCombinar = retratoCom({});
    if (semCombinar.status !== "ok") throw new Error("esperado ok");
    const daTabela = semCombinar.planos[0];
    const retrato = retratoCom({ adesoes: { [daTabela.id]: daTabela.adesao_original_centavos } });
    expect(ajustesDoRetrato(retrato, atual)?.adesoes).toEqual({});
  });

  it("estado com caixa diferente conta como igual", () => {
    expect(ajustesDoRetrato(retratoCom({ cupom_pct: 10 }), { ...atual, uf: "sp" })?.cupom_pct).toBe(10);
  });

  it.each<[string, Partial<VeiculoParaCalculo>]>([
    ["base", { base: "outra-base" }],
    ["estado", { uf: "RJ" }],
    ["tipo", { tipo: "moto" }],
    ["marca", { marca: "Fiat" }],
    ["modelo", { modelo: "Outro modelo" }],
    ["ano", { ano_modelo: 2007 }],
    ["ano vazio", { ano_modelo: null }],
    ["valor FIPE", { valor_fipe_centavos: 2580151 }],
  ])("com %s diferente, começa do zero", (_campo, diferenca) => {
    expect(ajustesDoRetrato(retratoCom({ cupom_pct: 10 }), { ...atual, ...diferenca })).toBeNull();
  });

  it("cotação fora da tabela não tem ajustes para reaproveitar", () => {
    const retrato = retratoCom({}, { valor_fipe_centavos: 999_999_999_00 });
    expect(retrato.status).toBe("fora_da_tabela");
    expect(ajustesDoRetrato(retrato, { ...atual, valor_fipe_centavos: 999_999_999_00 })).toBeNull();
  });
});
