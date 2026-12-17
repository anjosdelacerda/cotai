import { describe, expect, it } from "vitest";
import { cotar } from "../cotar";
import type { EntradaCotacao, ResultadoCotacao, ResultadoOk } from "../tipos";
import { catalogoReal } from "./dadosReais";

/* Resultados calculados por fora. Se algum divergir, o valor esperado NÃO muda: a regra é revista. */

const CLIO = { marca: "Renault", modelo: "Clio Authentique Hi-Flex 1.0 16V 5p", ano_modelo: 2006 };
const CLA = { marca: "Mercedes-Benz", modelo: "CLA-200 Urban 1.6 TB 16V/Flex Aut.", ano_modelo: 2014 };
const PULSE = { marca: "FIAT", modelo: "PULSE DRIVE 1.3 8V FLEX AUT.", ano_modelo: 2023 };
const FIESTA = { marca: "Ford", modelo: "Fiesta 1.0" };
const CB500F = { tipo: "moto" as const, marca: "Honda", modelo: "CB 500F", ano_modelo: 2018 };

function cotarCom(
  veiculo: Partial<EntradaCotacao>,
  uf: string | null,
  valor: number,
  extra: Partial<EntradaCotacao> = {},
): ResultadoCotacao {
  return cotar(
    {
      base: "ligados-internos",
      data: "2026-12-14",
      tipo: "carro",
      marca: "",
      modelo: "",
      ...veiculo,
      uf,
      valor_fipe_centavos: valor,
      ...extra,
    },
    catalogoReal,
  );
}

function ok(resultado: ResultadoCotacao): ResultadoOk {
  expect(resultado.status).toBe("ok");
  return resultado as ResultadoOk;
}

/** Mensalidade original de cada plano que apareceu, na ordem. */
function mensalidades(resultado: ResultadoCotacao): Record<string, number> {
  return Object.fromEntries(
    ok(resultado).planos.map((p) => [p.plano, p.mensalidade_original_centavos]),
  );
}

function finais(resultado: ResultadoCotacao): Record<string, number> {
  return Object.fromEntries(
    ok(resultado).planos.map((p) => [p.plano, p.mensalidade_final_centavos]),
  );
}

describe("B. contraprova", () => {
  it("1. PR, CLIO, 1500001: início da 2ª faixa", () => {
    const r = cotarCom(CLIO, "PR", 1500001);
    expect(mensalidades(r)).toEqual({ essencial: 9596, principal: 13806 });
    expect(ok(r).participacao.valor_centavos).toBe(170000);
  });

  it("2. SP, CLIO, 15000000: exatamente no teto", () => {
    const r = cotarCom(CLIO, "SP", 15000000);
    expect(mensalidades(r)).toEqual({ essencial: 47350, principal: 52230 });
    expect(ok(r).participacao.valor_centavos).toBe(1050000);
  });

  it("3. SP, CLIO, 15000001: acima do teto", () => {
    expect(cotarCom(CLIO, "SP", 15000001)).toMatchObject({
      status: "fora_da_tabela",
      motivo: "acima_do_teto",
      teto_centavos: 15000000,
    });
  });

  it("4. SP, CLA, 14000001 em 25/09: teto da tabela antiga", () => {
    expect(cotarCom(CLA, "SP", 14000001, { data: "2026-09-25" })).toMatchObject({
      status: "fora_da_tabela",
      tabela: "sudeste-2026-09-18",
      motivo: "acima_do_teto",
      teto_centavos: 14000000,
    });
  });

  it("5. SP, CLA, 14000001 hoje: cabe na tabela nova", () => {
    const r = cotarCom(CLA, "SP", 14000001);
    expect(mensalidades(r)).toEqual({ principal: 65430 });
    expect(ok(r).participacao.valor_centavos).toBe(980000);
  });

  it("6. SP, CLA em 29/09: último dia da tabela antiga", () => {
    expect(mensalidades(cotarCom(CLA, "SP", 9236100, { data: "2026-09-29" }))).toEqual({
      principal: 48240,
    });
  });

  it("7. SP, CLA em 30/09: primeiro dia da tabela nova", () => {
    expect(mensalidades(cotarCom(CLA, "SP", 9236100, { data: "2026-09-30" }))).toEqual({
      principal: 49740,
    });
  });

  it("8. SP, CLA em 18/09: primeiro dia da tabela antiga", () => {
    expect(mensalidades(cotarCom(CLA, "SP", 9236100, { data: "2026-09-18" }))).toEqual({
      principal: 48240,
    });
  });

  it("9. SP, CLA em 17/09: nenhuma tabela vigente", () => {
    expect(cotarCom(CLA, "SP", 9236100, { data: "2026-09-17" })).toMatchObject({
      status: "erro",
      codigo: "sem_tabela_vigente",
    });
  });

  it("10. PR, CLIO em 29/09: o Sul só tem tabela desde 30/09", () => {
    expect(cotarCom(CLIO, "PR", 1500000, { data: "2026-09-29" })).toMatchObject({
      status: "erro",
      codigo: "sem_tabela_vigente",
    });
  });

  it("11. SP, PULSE em 25/09: caminhonete na lista antiga, só Principal", () => {
    const r = cotarCom(PULSE, "SP", 8000000, { data: "2026-09-25" });
    expect(ok(r).categoria).toBe("caminhonete_especial");
    expect(mensalidades(r)).toEqual({ principal: 28840 });
    expect(ok(r).participacao.valor_centavos).toBe(560000);
  });

  it("12. SP, PULSE hoje: carro na lista nova", () => {
    const r = cotarCom(PULSE, "SP", 8000000);
    expect(ok(r).categoria).toBe("carro");
    expect(mensalidades(r)).toEqual({ essencial: 27505, principal: 32905 });
    expect(ok(r).participacao.valor_centavos).toBe(560000);
  });

  it("13. SP, Fiesta 1992: abaixo do ano mínimo", () => {
    expect(cotarCom({ ...FIESTA, ano_modelo: 1992 }, "SP", 1000000)).toMatchObject({
      status: "fora_da_tabela",
      motivo: "ano_nao_coberto",
      cobre_desde: 1993,
    });
  });

  const fiesta1993 = { essencial: 8990, principal: 12810 };

  it("14. SP, Fiesta 1993: no ano mínimo", () => {
    const r = cotarCom({ ...FIESTA, ano_modelo: 1993 }, "SP", 1000000);
    expect(mensalidades(r)).toEqual(fiesta1993);
    expect(ok(r).participacao.valor_centavos).toBe(150000);
  });

  it("15. SP, Fiesta sem ano: não confere o ano mínimo", () => {
    const comAno = cotarCom({ ...FIESTA, ano_modelo: 1993 }, "SP", 1000000);
    const semAno = cotarCom({ ...FIESTA, ano_modelo: null }, "SP", 1000000);
    expect(mensalidades(semAno)).toEqual(fiesta1993);
    expect(ok(semAno).participacao.valor_centavos).toBe(150000);
    expect(semAno).toEqual(comAno);
  });

  it("16. SP, Ducato: van sem faixa", () => {
    expect(
      cotarCom(
        { marca: "Fiat", modelo: "DUCATO CARGO 2.2 DIESEL (E6)", ano_modelo: 2023 },
        "SP",
        9000000,
      ),
    ).toMatchObject({ status: "fora_da_tabela", categoria: "van", motivo: "sem_faixa" });
  });

  it("17. SP, caminhão qualquer: direto para caminhão, sem faixa", () => {
    expect(
      cotarCom({ tipo: "caminhao", marca: "Qualquer", modelo: "Qualquer coisa" }, "SP", 9000000),
    ).toMatchObject({ status: "fora_da_tabela", categoria: "caminhao", motivo: "sem_faixa" });
  });

  it("18. PE, CB 500F, 8000000: moto no teto", () => {
    const r = cotarCom(CB500F, "PE", 8000000);
    expect(mensalidades(r)).toEqual({ motocicleta: 37000 });
    expect(ok(r).participacao.valor_centavos).toBe(500000);
  });

  it("19. PE, CB 500F, 8000001: moto acima do teto", () => {
    expect(cotarCom(CB500F, "PE", 8000001)).toMatchObject({
      status: "fora_da_tabela",
      motivo: "acima_do_teto",
      teto_centavos: 8000000,
    });
  });

  it("20. 'sp' minúsculo, CLIO, 2580150: participação com meio centavo", () => {
    const r = cotarCom(CLIO, "sp", 2580150);
    expect(mensalidades(r)).toEqual({ essencial: 13630, principal: 17830 });
    expect(ok(r).participacao.valor_centavos).toBe(180611);
  });

  it("21. PR, CLIO, 2580150, cupom 10", () => {
    expect(finais(cotarCom(CLIO, "PR", 2580150, { cupom_pct: 10 }))).toEqual({
      essencial: 9571,
      principal: 13712,
    });
  });

  it("22. SP, CLIO, 2580150, cupom 15 e vidros_75 no Essencial", () => {
    expect(
      finais(
        cotarCom(CLIO, "SP", 2580150, { cupom_pct: 15, adicionais: { essencial: ["vidros_75"] } }),
      ),
    ).toEqual({ essencial: 16686, principal: 15156 });
  });

  it("23. estado vazio: uf_obrigatoria", () => {
    expect(cotarCom(CLIO, "", 1500000)).toMatchObject({ status: "erro", codigo: "uf_obrigatoria" });
  });

  it("24. estado XX: uf_sem_regional", () => {
    expect(cotarCom(CLIO, "XX", 1500000)).toMatchObject({
      status: "erro",
      codigo: "uf_sem_regional",
    });
  });

  it("25. base nao-existe: base_inexistente", () => {
    expect(cotarCom(CLIO, "SP", 1500000, { base: "nao-existe" })).toMatchObject({
      status: "erro",
      codigo: "base_inexistente",
    });
  });
});
