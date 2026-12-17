import { describe, expect, it } from "vitest";
import { cotar } from "@/domain/cotacao/cotar";
import { catalogoReal } from "@/domain/cotacao/testes/dadosReais";
import type { EntradaCotacao, ResultadoForaDaTabela, ResultadoOk } from "@/domain/cotacao/tipos";
import type { DadosVeiculo } from "@/features/negociacoes/types";
import { formatarNumeroCotacao, montarRetrato, nomesDoResultado } from "./retrato";

const cliente = { nome: "Maria Souza", celular: "11987654321", email: null };
const base = { id: "ligados-internos", nome: "Ligados Internos" };
const cotadoPor = { id: "u1", nome: "Fernando Lacerda" };

function cotarCom(entrada: Partial<EntradaCotacao>) {
  const completa: EntradaCotacao = {
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro",
    marca: "Renault",
    modelo: "Clio Authentique Hi-Flex 1.0 16V 5p",
    ano_modelo: 2006,
    valor_fipe_centavos: 2580150,
    ...entrada,
  };
  const veiculo: DadosVeiculo = {
    tipo: completa.tipo,
    marca: completa.marca,
    modelo: completa.modelo,
    ano_modelo: completa.ano_modelo ?? null,
    valor_fipe_centavos: completa.valor_fipe_centavos,
    uf: completa.uf ?? null,
    placa: "ABC1D23",
  };
  return { resultado: cotar(completa, catalogoReal), veiculo, data: completa.data };
}

describe("retrato da cotação (R26)", () => {
  it("cotação ok: textos, valores por plano, escolhido e validade", () => {
    const { resultado, veiculo, data } = cotarCom({
      plano: "essencial",
      cupom_pct: 15,
      adicionais: { essencial: ["vidros_75"] },
      adesoes: { essencial: 0 },
    });
    expect(resultado.status).toBe("ok");
    const ok = resultado as ResultadoOk;

    const retrato = montarRetrato({ resultado: ok, catalogo: catalogoReal, data, cliente, veiculo, base, cotadoPor });
    if (retrato.status !== "ok") throw new Error("esperado ok");

    expect(retrato.versao).toBe(1);
    expect(retrato.data_cotacao).toBe("2026-12-14");
    expect(retrato.valida_ate).toBe("2026-12-21");
    expect(retrato.estado).toEqual({ uf: "SP", nome: "São Paulo" });
    expect(retrato.veiculo).toMatchObject({ tipo_nome: "Carro", placa: "ABC1D23", valor_fipe_centavos: 2580150 });
    expect(retrato.regional.nome).not.toBe(retrato.regional.id);
    expect(retrato.tabela.nome).not.toBe(retrato.tabela.id);
    expect(retrato.categoria).toEqual({ id: "carro", nome: "Carro" });
    expect(retrato.cotado_por).toEqual(cotadoPor);
    expect(retrato).not.toHaveProperty("whatsapp");
    expect(retrato.plano_escolhido?.id).toBe("essencial");
    expect(retrato.adesao_final_centavos).toBe(0);
    expect(retrato.cupom_pct).toBe(15);

    expect(retrato.planos).toHaveLength(ok.planos.length);
    for (const [i, plano] of retrato.planos.entries()) {
      const doCalculo = ok.planos[i];
      expect(plano.id).toBe(doCalculo.plano);
      expect(plano.mensalidade_final_centavos).toBe(doCalculo.mensalidade_final_centavos);
      expect(plano.mensalidade_original_centavos).toBe(doCalculo.mensalidade_original_centavos);
      expect(plano.servicos.every((s) => typeof s === "string" && s.length > 0)).toBe(true);
      expect(plano.adicionais.every((a) => a.nome.length > 0)).toBe(true);
    }
    const essencial = retrato.planos.find((p) => p.id === "essencial");
    expect(essencial?.escolhido).toBe(true);
    expect(essencial?.adicionais.find((a) => a.id === "vidros_75")?.marcado).toBe(true);
    expect(essencial?.mensalidade_final_centavos).toBe(16686);
  });

  it("fora da tabela: sem planos, com motivo, mensagem e teto", () => {
    const { resultado, veiculo, data } = cotarCom({ valor_fipe_centavos: 15000001 });
    expect(resultado.status).toBe("fora_da_tabela");
    const retrato = montarRetrato({
      resultado: resultado as ResultadoForaDaTabela,
      catalogo: catalogoReal,
      data,
      cliente,
      veiculo,
      base,
      cotadoPor,
    });
    expect(retrato).toMatchObject({
      status: "fora_da_tabela",
      motivo: "acima_do_teto",
      teto_centavos: 15000000,
      valida_ate: null,
      planos: [],
    });
    if (retrato.status === "fora_da_tabela") expect(retrato.mensagem.length).toBeGreaterThan(0);
  });

  it("número com 6 dígitos", () => {
    expect(formatarNumeroCotacao(7)).toBe("000007");
    expect(formatarNumeroCotacao(1234567)).toBe("1234567");
  });
});

describe("nomesDoResultado (simulação)", () => {
  it("fora da tabela: regional, tabela e categoria com o nome do catálogo, não o código", () => {
    const { resultado } = cotarCom({ valor_fipe_centavos: 15_000_001 });
    if (resultado.status !== "fora_da_tabela") throw new Error(`esperado fora_da_tabela, veio ${resultado.status}`);
    const nomes = nomesDoResultado(resultado, catalogoReal);
    const regional = catalogoReal.regionais.find((r) => r.id === resultado.regional);
    const tabela = catalogoReal.tabelas.find((t) => t.id === resultado.tabela);
    expect(nomes.regional).toEqual({ id: resultado.regional, nome: regional?.nome });
    expect(nomes.tabela).toEqual({ id: resultado.tabela, nome: tabela?.nome });
    expect(nomes.regional.nome).not.toBe(nomes.regional.id);
  });
});
