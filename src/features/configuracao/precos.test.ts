import { describe, expect, it } from "vitest";
import { catalogoReal } from "@/domain/cotacao/testes/dadosReais";
import { esquemaComposicao, esquemaDadosDaTabela, esquemaFaixa, esquemaNovoPlano, esquemaDadosDoPlano, errosPorCampo } from "./esquemas";
import {
  bpsDoTexto,
  comOrdem,
  faixaSemPlanos,
  mover,
  mudancasDeMensalidades,
  regionalFicaSemTabela,
  situacaoDaTabela,
  textoDaAdesao,
  textoDaMensalidade,
  textoDaParticipacao,
  textoDoBps,
} from "./precos";
import type { VigenciaDeTabela } from "./types";

describe("percentual em texto para bps", () => {
  it.each([
    ["7", 700],
    ["7,5", 750],
    ["7.5", 750],
    ["7,25", 725],
    ["7,05", 705],
    [" 10 % ", 1000],
    ["0", 0],
    ["100", 10_000],
  ])("%j vira %i bps", (texto, bps) => {
    expect(bpsDoTexto(texto)).toBe(bps);
  });

  it.each(["", "abc", "7,555", "-1", "100,01", "101", "7,", ",5", "1e2"])("%j é recusado", (texto) => {
    expect(bpsDoTexto(texto)).toBeNull();
  });

  it("volta para texto", () => {
    expect(textoDoBps(700)).toBe("7");
    expect(textoDoBps(750)).toBe("7,5");
    expect(textoDoBps(705)).toBe("7,05");
    expect(textoDoBps(725)).toBe("7,25");
  });
});

describe("mensalidades: vazio é diferente de zero", () => {
  it("zero grava zero; vazio apaga", () => {
    expect(mudancasDeMensalidades({ essencial: 0, principal: null, moto: 15000 })).toEqual({
      gravar: [
        { plano_id: "essencial", mensalidade_centavos: 0 },
        { plano_id: "moto", mensalidade_centavos: 15000 },
      ],
      remover: ["principal"],
    });
  });

  it("faixa sem plano só quando todos estão vazios", () => {
    expect(faixaSemPlanos({ essencial: null, principal: null })).toBe(true);
    expect(faixaSemPlanos({ essencial: 0, principal: null })).toBe(false);
    expect(faixaSemPlanos({})).toBe(true);
  });

  it("o esquema aceita zero e vazio, e recusa negativo", () => {
    const base = { adesao_centavos: null, participacao: { tipo: "fixa", centavos: 0 }, cobra_rastreador: false };
    expect(esquemaFaixa.parse({ ...base, mensalidades: { a: 0, b: null } }).mensalidades).toEqual({ a: 0, b: null });
    expect(esquemaFaixa.safeParse({ ...base, mensalidades: { a: -1 } }).success).toBe(false);
    expect(esquemaFaixa.parse({ ...base, mensalidades: {} }).confirmado).toBe(false);
  });

  it("participação percentual em bps inteiro, até 100%", () => {
    const base = { mensalidades: {}, adesao_centavos: 0, cobra_rastreador: true };
    expect(esquemaFaixa.safeParse({ ...base, participacao: { tipo: "percentual", bps: 750 } }).success).toBe(true);
    expect(esquemaFaixa.safeParse({ ...base, participacao: { tipo: "percentual", bps: 7.5 } }).success).toBe(false);
    expect(esquemaFaixa.safeParse({ ...base, participacao: { tipo: "percentual", bps: 10_001 } }).success).toBe(false);
    expect(esquemaFaixa.safeParse({ ...base, participacao: { tipo: "fixa", bps: 700 } }).success).toBe(false);
  });
});

describe("situação da tabela (R4)", () => {
  const sudeste: VigenciaDeTabela[] = catalogoReal.tabelas
    .filter((t) => t.regional === "sudeste")
    .map((t) => ({ id: t.id, regional_id: t.regional, vigente_de: t.vigente_de, vigente_ate: t.vigente_ate }));
  const antiga = sudeste.find((t) => t.vigente_ate !== null);
  const atual = sudeste.find((t) => t.vigente_ate === null);

  it("o Sudeste tem as duas tabelas do playbook", () => {
    expect(sudeste).toHaveLength(2);
    expect(antiga).toMatchObject({ vigente_de: "2026-09-18", vigente_ate: "2026-09-29" });
    expect(atual).toMatchObject({ vigente_de: "2026-09-30" });
  });

  it("hoje: a de setembro está encerrada e a atual vigente", () => {
    if (!antiga || !atual) throw new Error("faltam as tabelas do Sudeste");
    expect(situacaoDaTabela(antiga, sudeste, "2026-12-17")).toBe("encerrada");
    expect(situacaoDaTabela(atual, sudeste, "2026-12-17")).toBe("vigente");
  });

  it("as duas pontas valem", () => {
    if (!antiga || !atual) throw new Error("faltam as tabelas do Sudeste");
    expect(situacaoDaTabela(antiga, sudeste, "2026-09-18")).toBe("vigente");
    expect(situacaoDaTabela(antiga, sudeste, "2026-09-29")).toBe("vigente");
    expect(situacaoDaTabela(atual, sudeste, "2026-09-29")).toBe("futura");
    expect(situacaoDaTabela(atual, sudeste, "2026-09-30")).toBe("vigente");
  });

  it("duas valendo no mesmo dia: a de início mais recente vence, a outra é substituída", () => {
    const velha = { id: "v", regional_id: "r", vigente_de: "2026-01-01", vigente_ate: null };
    const nova = { id: "n", regional_id: "r", vigente_de: "2026-06-01", vigente_ate: null };
    const deOutra = { id: "o", regional_id: "x", vigente_de: "2026-07-01", vigente_ate: null };
    const todas = [velha, nova, deOutra];
    expect(situacaoDaTabela(velha, todas, "2026-07-01")).toBe("substituida");
    expect(situacaoDaTabela(nova, todas, "2026-07-01")).toBe("vigente");
    expect(situacaoDaTabela(velha, todas, "2026-05-31")).toBe("vigente");
  });

  it("avisa quando a regional fica sem tabela hoje", () => {
    if (!atual) throw new Error("falta a tabela atual");
    expect(regionalFicaSemTabela(sudeste, { ...atual, vigente_ate: "2026-12-16" }, "2026-12-17")).toBe(true);
    expect(regionalFicaSemTabela(sudeste, { ...atual, vigente_ate: "2026-12-17" }, "2026-12-17")).toBe(false);
    expect(regionalFicaSemTabela(sudeste, { ...atual, vigente_de: "2026-12-18" }, "2026-12-17")).toBe(true);
  });
});

describe("ordem dos serviços (R18)", () => {
  const lista = ["a", "b", "c"];

  it("sobe e desce", () => {
    expect(mover(lista, 2, -1)).toEqual(["a", "c", "b"]);
    expect(mover(lista, 0, 1)).toEqual(["b", "a", "c"]);
    expect(lista).toEqual(["a", "b", "c"]);
  });

  it("não passa das pontas", () => {
    expect(mover(lista, 0, -1)).toBe(lista);
    expect(mover(lista, 2, 1)).toBe(lista);
  });

  it("a ordem gravada é a da tela, de 1 a n", () => {
    expect(comOrdem([{ id: "c" }, { id: "a" }])).toEqual([
      { id: "c", ordem: 1 },
      { id: "a", ordem: 2 },
    ]);
  });
});

describe("validações de plano e tabela", () => {
  it("plano novo: nome, tipo e ordem", () => {
    expect(esquemaNovoPlano.safeParse({ nome: "Plano", descricao: null, tipo_veiculo: "carro", ordem: 3 }).success).toBe(true);
    const erros = errosPorCampo(esquemaNovoPlano.safeParse({ nome: "", descricao: null, tipo_veiculo: "barco", ordem: -1 }));
    expect(Object.keys(erros).sort()).toEqual(["nome", "ordem", "tipo_veiculo"]);
  });

  it("editar o plano não aceita mudar o tipo", () => {
    expect(esquemaDadosDoPlano.safeParse({ nome: "P", descricao: null, ordem: 1, regionais: [], tipo_veiculo: "moto" }).success).toBe(false);
  });

  it("composição sem serviço ou adicional repetido", () => {
    expect(esquemaComposicao.safeParse({ servicos: [{ servico_id: "a", detalhe: null }, { servico_id: "a", detalhe: "x" }], adicionais: [] }).success).toBe(false);
    expect(esquemaComposicao.parse({ servicos: [{ servico_id: "a", detalhe: "  " }], adicionais: [{ adicional_id: "b", preco_centavos: 0 }] }).servicos[0].detalhe).toBeNull();
  });

  it("tabela: data final não pode ser antes da inicial; vazia é sem fim", () => {
    const base = { nome: "T", vigente_de: "2026-09-30", adesao_padrao_centavos: 24999 };
    expect(esquemaDadosDaTabela.safeParse({ ...base, vigente_ate: null }).success).toBe(true);
    expect(esquemaDadosDaTabela.safeParse({ ...base, vigente_ate: "2026-09-30" }).success).toBe(true);
    expect(errosPorCampo(esquemaDadosDaTabela.safeParse({ ...base, vigente_ate: "2026-09-29" })).vigente_ate).toBe(
      "A data final não pode ser antes da inicial.",
    );
    expect(esquemaDadosDaTabela.safeParse({ ...base, vigente_de: "2026-02-30", vigente_ate: null }).success).toBe(false);
  });
});

describe("textos da lista de faixas", () => {
  const espacoFixo = (texto: string) => texto.replace(/\s/g, " ");

  it("plano sem preço aparece como não oferecido, e zero aparece como R$ 0,00", () => {
    expect(textoDaMensalidade(undefined)).toBe("Não oferecido");
    expect(espacoFixo(textoDaMensalidade(0))).toBe("R$ 0,00");
  });

  it("adesão vazia mostra a padrão da tabela com a marca, e a própria aparece só com o valor", () => {
    expect(espacoFixo(textoDaAdesao(null, 24_999))).toBe("R$ 249,99 (padrão)");
    expect(espacoFixo(textoDaAdesao(0, 24_999))).toBe("R$ 0,00");
    expect(espacoFixo(textoDaAdesao(15_000, 24_999))).toBe("R$ 150,00");
  });

  it("participação fixa em reais e percentual sobre a FIPE", () => {
    expect(espacoFixo(textoDaParticipacao({ tipo: "fixa", centavos: 150_000 }))).toBe("R$ 1.500,00");
    expect(textoDaParticipacao({ tipo: "percentual", bps: 750 })).toBe("7,5% da FIPE");
  });
});
