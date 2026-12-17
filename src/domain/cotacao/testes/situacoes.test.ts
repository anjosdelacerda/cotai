import { describe, expect, it } from "vitest";
import { cotar } from "../cotar";
import type { Catalogo, EntradaCotacao, ResultadoCotacao, ResultadoOk } from "../tipos";

/* Catálogo pequeno inventado, para situações que os dados reais não têm. */
const catalogo: Catalogo = {
  regionais: [
    { id: "r1", nome: "Regional 1", ufs: ["AA", "BB"] },
    { id: "r2", nome: "Regional 2", ufs: ["CC"] },
  ],
  bases: [
    { id: "multi", nome: "Base multi", publico: "interno", regionais: ["r1", "r2"] },
    { id: "so-r1", nome: "Base só r1", publico: "interno", regionais: ["r1"] },
  ],
  categorias: [
    { id: "c1", nome: "Categoria 1", tipo_veiculo: "carro", desempate: 2 },
    { id: "c2", nome: "Categoria 2", tipo_veiculo: "carro", desempate: 1 },
    { id: "m", nome: "Moto", tipo_veiculo: "moto", desempate: 1 },
    { id: "k", nome: "Caminhão", tipo_veiculo: "caminhao", desempate: 1 },
  ],
  servicos: [
    { id: "s1", nome: "Guincho", tipo: "assistencia" },
    { id: "s2", nome: "Vidros", tipo: "cobertura" },
  ],
  adicionais: [
    { id: "a1", nome: "Adicional 1", preco_centavos: 1000, conflita_com: ["a2"] },
    { id: "a2", nome: "Adicional 2", preco_centavos: 2000, conflita_com: [] },
    { id: "a3", nome: "Adicional 3", preco_centavos: 500, conflita_com: ["a2"] },
  ],
  planos: [
    {
      id: "p1",
      nome: "Plano 1",
      descricao: "Descrição 1",
      tipo_veiculo: "carro",
      ordem: 20,
      regionais: ["r1", "r2"],
      composicao: {
        r1: {
          servicos: [{ servico: "s1", detalhe: "100km" }, { servico: "s2" }],
          adicionais: [
            { adicional: "a1", preco_centavos: 1000 },
            { adicional: "a2", preco_centavos: 2000 },
            { adicional: "a3", preco_centavos: 500 },
          ],
        },
      },
    },
    {
      id: "p0",
      nome: "Plano 0",
      descricao: "Descrição 0",
      tipo_veiculo: "carro",
      ordem: 10,
      regionais: ["r1"],
      composicao: { r1: { servicos: [{ servico: "s1" }], adicionais: [] } },
    },
  ],
  tabelas: [
    {
      id: "r1-antiga",
      regional: "r1",
      nome: "R1 antiga",
      vigente_de: "2026-01-01",
      vigente_ate: null,
      adesao_padrao_centavos: 2999,
      lista_de_veiculos: "L",
      teto_centavos: {},
      faixas: [
        {
          categoria: "c1",
          fipe_de_centavos: 0,
          fipe_ate_centavos: 1000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 100 },
          cobra_rastreador: false,
          mensalidades: { p0: 111, p1: 222 },
        },
      ],
    },
    {
      id: "r1-nova",
      regional: "r1",
      nome: "R1 nova",
      vigente_de: "2026-06-01",
      vigente_ate: null,
      adesao_padrao_centavos: 2999,
      lista_de_veiculos: "L",
      teto_centavos: {},
      faixas: [
        {
          categoria: "c1",
          fipe_de_centavos: 0,
          fipe_ate_centavos: 1000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 100 },
          cobra_rastreador: false,
          mensalidades: { p0: 100, p1: 200 },
        },
        {
          categoria: "c1",
          fipe_de_centavos: 1001,
          fipe_ate_centavos: 2000,
          adesao_centavos: 5000,
          participacao: { tipo: "percentual", bps: 1000 },
          cobra_rastreador: true,
          mensalidades: { p1: 300 },
        },
        {
          categoria: "c1",
          fipe_de_centavos: 2001,
          fipe_ate_centavos: 3000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 100 },
          cobra_rastreador: false,
          mensalidades: {},
        },
        {
          categoria: "c1",
          fipe_de_centavos: 4001,
          fipe_ate_centavos: 5000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 100 },
          cobra_rastreador: false,
          mensalidades: { p1: 999 },
        },
        {
          categoria: "c2",
          fipe_de_centavos: 0,
          fipe_ate_centavos: 2000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 100 },
          cobra_rastreador: false,
          mensalidades: { p1: 400 },
        },
      ],
    },
    {
      id: "r2",
      regional: "r2",
      nome: "R2",
      vigente_de: "2026-01-01",
      vigente_ate: null,
      adesao_padrao_centavos: 2999,
      lista_de_veiculos: "L",
      teto_centavos: {},
      faixas: [
        {
          categoria: "c1",
          fipe_de_centavos: 0,
          fipe_ate_centavos: 1000,
          adesao_centavos: null,
          participacao: { tipo: "fixa", centavos: 100 },
          cobra_rastreador: false,
          mensalidades: { p0: 50 },
        },
      ],
    },
  ],
  listas_de_veiculos: {
    L: {
      c1: [
        {
          marca: "Marca X",
          ano_minimo: null,
          familias: ["GOL", "GOL CITY"],
          versoes: ["GOL SPECIAL 1.0", "GOL TRACK"],
        },
      ],
      c2: [
        {
          marca: "MARCA X",
          ano_minimo: null,
          familias: ["GOL", "GOL SPECIAL"],
          versoes: ["GOL TRACK"],
        },
      ],
    },
  },
};

const entradaPadrao: EntradaCotacao = {
  data: "2026-07-01",
  base: "multi",
  uf: "AA",
  tipo: "carro",
  marca: "Marca X",
  modelo: "Gol 1.0",
  valor_fipe_centavos: 500,
};

const cotarCom = (extra: Partial<EntradaCotacao>): ResultadoCotacao =>
  cotar({ ...entradaPadrao, ...extra }, catalogo);

function ok(resultado: ResultadoCotacao): ResultadoOk {
  expect(resultado.status).toBe("ok");
  return resultado as ResultadoOk;
}

const plano = (resultado: ResultadoCotacao, id: string) => {
  const encontrado = ok(resultado).planos.find((p) => p.plano === id);
  if (!encontrado) throw new Error(`Plano ${id} não apareceu`);
  return encontrado;
};

describe("C. situações com catálogo inventado", () => {
  describe("adicionais", () => {
    it("conflito quando o primeiro cita o segundo (a1 cita a2)", () => {
      expect(cotarCom({ modelo: "Gol City", adicionais: { p1: ["a1", "a2"] } })).toMatchObject({
        status: "erro",
        codigo: "adicionais_conflitantes",
      });
    });

    it("conflito quando o segundo cita o primeiro (a3 cita a2, marcados como a2, a3)", () => {
      expect(cotarCom({ modelo: "Gol City", adicionais: { p1: ["a2", "a3"] } })).toMatchObject({
        status: "erro",
        codigo: "adicionais_conflitantes",
      });
    });

    it("ordem da composição, sem repetidos e ignorando o que não está nela", () => {
      const r = cotarCom({ modelo: "Gol City", adicionais: { p1: ["a3", "a1", "a3", "zz"] } });
      const p1 = plano(r, "p1");
      expect(p1.adicionais_marcados).toEqual(["a1", "a3"]);
      expect(p1.adicionais_centavos).toBe(1500);
      expect(p1.mensalidade_original_centavos).toBe(200);
      expect(p1.mensalidade_final_centavos).toBe(1700);
      expect(p1.adicionais_oferecidos.map((a) => [a.adicional, a.marcado])).toEqual([
        ["a1", true],
        ["a2", false],
        ["a3", true],
      ]);
    });

    it("adicionais de plano que não apareceu são ignorados", () => {
      const r = cotarCom({ modelo: "Gol City", adicionais: { nao_apareceu: ["a1", "a2"] } });
      expect(ok(r).planos.every((p) => p.adicionais_marcados.length === 0)).toBe(true);
    });

    it("serviços como texto, com o detalhe", () => {
      expect(plano(cotarCom({ modelo: "Gol City" }), "p1").servicos).toEqual([
        "Guincho — 100km",
        "Vidros",
      ]);
    });
  });

  describe("regional e base", () => {
    it("regional_fora_da_base", () => {
      expect(cotarCom({ base: "so-r1", uf: "CC" })).toMatchObject({
        status: "erro",
        codigo: "regional_fora_da_base",
      });
    });

    it.each([[""], [null], [undefined], ["  "]])(
      "base com uma regional só, estado %j: vale a regional dela",
      (uf) => {
        expect(ok(cotarCom({ base: "so-r1", uf, modelo: "Gol City" })).regional).toBe("r1");
      },
    );

    it.each([[""], [null], [undefined]])("base com várias regionais, estado %j: uf_obrigatoria", (uf) => {
      expect(cotarCom({ uf })).toMatchObject({ status: "erro", codigo: "uf_obrigatoria" });
    });
  });

  describe("planos", () => {
    it("sem_plano_na_faixa: faixa sem mensalidade", () => {
      expect(cotarCom({ modelo: "Gol City", valor_fipe_centavos: 2500 })).toMatchObject({
        status: "erro",
        codigo: "sem_plano_na_faixa",
      });
    });

    it("sem_plano_na_faixa: o plano da faixa não atende a regional", () => {
      expect(cotarCom({ uf: "CC", modelo: "Gol City" })).toMatchObject({
        status: "erro",
        codigo: "sem_plano_na_faixa",
      });
    });

    it("plano_indisponivel: o plano não apareceu nessa faixa", () => {
      expect(
        cotarCom({ modelo: "Gol City", valor_fipe_centavos: 1500, plano: "p0" }),
      ).toMatchObject({ status: "erro", codigo: "plano_indisponivel" });
    });

    it("planos na ordem de planos[].ordem", () => {
      expect(ok(cotarCom({ modelo: "Gol City" })).planos.map((p) => p.plano)).toEqual(["p0", "p1"]);
    });
  });

  describe("tabela vigente", () => {
    it("duas vigentes ao mesmo tempo: vence a de vigente_de mais recente", () => {
      const r = ok(cotarCom({ modelo: "Gol City" }));
      expect(r.tabela).toBe("r1-nova");
      expect(plano(r, "p1").mensalidade_original_centavos).toBe(200);
    });

    it("antes da nova começar, só a antiga serve", () => {
      expect(ok(cotarCom({ modelo: "Gol City", data: "2026-03-01" })).tabela).toBe("r1-antiga");
    });
  });

  describe("categoria (R8)", () => {
    it("versão exata vence família, mesmo de categoria com desempate menor", () => {
      expect(ok(cotarCom({ modelo: "Gol Special 1.0" })).categoria).toBe("c1");
    });

    it("família mais longa vence a curta, mesmo de categoria com desempate menor", () => {
      expect(ok(cotarCom({ modelo: "Gol City 1.6" })).categoria).toBe("c1");
    });

    it("mesma família nas duas categorias: menor desempate", () => {
      expect(ok(cotarCom({ modelo: "Gol 1.0" })).categoria).toBe("c2");
    });

    it("mesma versão nas duas categorias: menor desempate", () => {
      expect(ok(cotarCom({ modelo: "Gol Track" })).categoria).toBe("c2");
    });

    it("marca fora da lista: nao_coberto", () => {
      expect(cotarCom({ marca: "Outra" })).toMatchObject({
        status: "fora_da_tabela",
        motivo: "nao_coberto",
        categoria: null,
      });
    });
  });

  describe("faixa, adesão e rastreador", () => {
    it("faixa com adesão própria vence a adesão padrão", () => {
      const r = ok(cotarCom({ modelo: "Gol City", valor_fipe_centavos: 1500 }));
      expect(r.adesao_final_centavos).toBe(5000);
      expect(plano(r, "p1").adesao_original_centavos).toBe(5000);
    });

    it("faixa sem adesão própria usa a padrão", () => {
      expect(ok(cotarCom({ modelo: "Gol City" })).adesao_final_centavos).toBe(2999);
    });

    it("faixa que exige rastreador", () => {
      expect(ok(cotarCom({ modelo: "Gol City", valor_fipe_centavos: 1500 })).cobra_rastreador).toBe(
        true,
      );
    });

    it("participação percentual com meio centavo para cima (10% de 1555 = 155,5)", () => {
      expect(
        ok(cotarCom({ modelo: "Gol City", valor_fipe_centavos: 1555 })).participacao,
      ).toEqual({ tipo: "percentual", bps: 1000, valor_centavos: 156 });
    });

    it("abaixo do teto, num buraco entre faixas: sem_faixa", () => {
      expect(cotarCom({ modelo: "Gol City", valor_fipe_centavos: 3500 })).toMatchObject({
        status: "fora_da_tabela",
        motivo: "sem_faixa",
        teto_centavos: null,
      });
    });

    it("teto é o maior fipe_ate da categoria na tabela", () => {
      expect(cotarCom({ modelo: "Gol City", valor_fipe_centavos: 5001 })).toMatchObject({
        status: "fora_da_tabela",
        motivo: "acima_do_teto",
        teto_centavos: 5000,
      });
    });
  });

  describe("adesão combinada", () => {
    it("0 no plano escolhido é válido e vira a adesão da cotação", () => {
      const r = ok(cotarCom({ modelo: "Gol City", plano: "p1", adesoes: { p1: 0 } }));
      expect(r.adesao_final_centavos).toBe(0);
      expect(r.adesao_original_centavos).toBe(2999);
      expect(plano(r, "p1")).toMatchObject({
        selecionado: true,
        adesao_original_centavos: 2999,
        adesao_final_centavos: 0,
      });
    });

    it("em plano não escolhido: fica no plano, a cotação usa a do escolhido", () => {
      const r = ok(cotarCom({ modelo: "Gol City", plano: "p0", adesoes: { p1: 1234 } }));
      expect(plano(r, "p1").adesao_final_centavos).toBe(1234);
      expect(plano(r, "p0").adesao_final_centavos).toBe(2999);
      expect(r.adesao_final_centavos).toBe(2999);
    });

    it("sem plano escolhido: a adesão da cotação é a de tabela", () => {
      const r = ok(cotarCom({ modelo: "Gol City", adesoes: { p1: 0 } }));
      expect(r.plano_escolhido).toBeNull();
      expect(r.adesao_final_centavos).toBe(2999);
    });

    it("adesão de plano que não apareceu é ignorada, mesmo inválida", () => {
      expect(cotarCom({ modelo: "Gol City", adesoes: { nao_apareceu: -1 } }).status).toBe("ok");
    });
  });

  describe("entrada inválida", () => {
    it.each<[string, Partial<EntradaCotacao>]>([
      ["cupom 0", { cupom_pct: 0 }],
      ["cupom 20", { cupom_pct: 20 }],
      ["adesão negativa", { adesoes: { p1: -1 } }],
      ["adesão com fração de centavo", { adesoes: { p1: 10.5 } }],
      ["valor FIPE negativo", { valor_fipe_centavos: -1 }],
      ["valor FIPE com fração", { valor_fipe_centavos: 100.5 }],
      ["data que não existe", { data: "2026-02-30" }],
      ["data fora do formato", { data: "01/07/2026" }],
    ])("%s", (_nome, extra) => {
      expect(cotarCom({ modelo: "Gol City", ...extra })).toMatchObject({
        status: "erro",
        codigo: "entrada_invalida",
      });
    });

    it("cupom null é sem cupom", () => {
      const r = ok(cotarCom({ modelo: "Gol City", cupom_pct: null }));
      expect(r.cupom_pct).toBeNull();
      expect(plano(r, "p1").mensalidade_final_centavos).toBe(200);
    });
  });
});
