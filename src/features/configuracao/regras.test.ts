import { describe, expect, it } from "vitest";
import {
  combinaComBusca,
  conflitosDoAdicional,
  gerarId,
  nomeParaComparar,
  nomeRepetido,
  idDoNome,
  listarComE,
  mudancasDeConflito,
  problemaNaAutoEdicao,
  ufsEmOutraRegional,
} from "./regras";

describe("id gerado do nome", () => {
  it("minúsculas, sem acento e com _", () => {
    expect(idDoNome("Vidros 75%")).toBe("vidros_75");
    expect(idDoNome("  Proteção de Vidros & Faróis ")).toBe("protecao_de_vidros_farois");
    expect(idDoNome("Região Sul-Sudeste")).toBe("regiao_sul_sudeste");
  });

  it("nome sem letra nem número vira item", () => {
    expect(idDoNome("%%%")).toBe("item");
  });

  it("com sufixo quando já existe", () => {
    expect(gerarId("Sul", [])).toBe("sul");
    expect(gerarId("Sul", ["sul"])).toBe("sul_2");
    expect(gerarId("Sul", ["sul", "sul_2", "sul_3"])).toBe("sul_4");
    expect(gerarId("Sul", ["sul_2"])).toBe("sul");
  });
});

describe("conflito vale para os dois lados", () => {
  const ligacoes = [
    { adicional_id: "a", conflita_com_id: "b" },
    { adicional_id: "c", conflita_com_id: "a" },
    { adicional_id: "b", conflita_com_id: "c" },
  ];

  it("lê dos dois sentidos", () => {
    expect(conflitosDoAdicional("a", ligacoes)).toEqual(["b", "c"]);
    expect(conflitosDoAdicional("b", ligacoes)).toEqual(["a", "c"]);
    expect(conflitosDoAdicional("c", ligacoes)).toEqual(["a", "b"]);
    expect(conflitosDoAdicional("d", ligacoes)).toEqual([]);
  });

  it("não duplica quando já existe no outro sentido", () => {
    expect(mudancasDeConflito("a", ligacoes, ["b", "c"])).toEqual({ incluir: [], remover: [] });
  });

  it("tirar remove a linha nos dois sentidos", () => {
    expect(mudancasDeConflito("a", ligacoes, [])).toEqual({
      incluir: [],
      remover: [
        { adicional_id: "a", conflita_com_id: "b" },
        { adicional_id: "c", conflita_com_id: "a" },
      ],
    });
  });

  it("incluir grava uma vez só, a partir do adicional editado", () => {
    expect(mudancasDeConflito("d", ligacoes, ["a", "b", "a"])).toEqual({
      incluir: [
        { adicional_id: "d", conflita_com_id: "a" },
        { adicional_id: "d", conflita_com_id: "b" },
      ],
      remover: [],
    });
  });

  it("um adicional não conflita com ele mesmo", () => {
    expect(mudancasDeConflito("a", [], ["a"]).incluir).toEqual([]);
  });

  it("não mexe em ligações de outros adicionais", () => {
    const { remover } = mudancasDeConflito("a", ligacoes, ["b"]);
    expect(remover).toEqual([{ adicional_id: "c", conflita_com_id: "a" }]);
  });
});

describe("regras do próprio admin", () => {
  it("não pode se desativar", () => {
    expect(problemaNaAutoEdicao("eu", "eu", { ativo: false, papel: "admin" })).toMatch(/desativar/);
  });

  it("não pode tirar o próprio papel de admin", () => {
    expect(problemaNaAutoEdicao("eu", "eu", { ativo: true, papel: "vendedor" })).toMatch(/admin/);
  });

  it("pode editar o resto de si mesmo", () => {
    expect(problemaNaAutoEdicao("eu", "eu", { ativo: true, papel: "admin" })).toBeNull();
  });

  it("pode desativar e mudar o papel de outra pessoa", () => {
    expect(problemaNaAutoEdicao("eu", "outro", { ativo: false, papel: "vendedor" })).toBeNull();
  });
});

describe("estado em uma regional só (R1)", () => {
  const ocupadas = [
    { uf: "SP", regional_id: "sudeste" },
    { uf: "RJ", regional_id: "sudeste" },
    { uf: "PR", regional_id: "sul" },
  ];

  it("acha os estados de outra regional", () => {
    expect(ufsEmOutraRegional("sul", ["PR", "SP"], ocupadas)).toEqual([{ uf: "SP", regional_id: "sudeste" }]);
  });

  it("os da própria regional não contam", () => {
    expect(ufsEmOutraRegional("sudeste", ["SP", "RJ"], ocupadas)).toEqual([]);
  });

  it("regional nova: qualquer estado ocupado conta", () => {
    expect(ufsEmOutraRegional(null, ["PR", "AC"], ocupadas)).toEqual([{ uf: "PR", regional_id: "sul" }]);
  });
});

describe("busca e textos", () => {
  it("ignora acento, maiúscula e ordem das palavras", () => {
    expect(combinaComBusca(["Assistência 24h", "Guincho"], "guincho assistencia")).toBe(true);
    expect(combinaComBusca(["Vidros"], "farol")).toBe(false);
    expect(combinaComBusca(["Vidros"], "  ")).toBe(true);
  });

  it("lista com vírgula e e", () => {
    expect(listarComE([])).toBe("");
    expect(listarComE(["usuários"])).toBe("usuários");
    expect(listarComE(["usuários", "negociações", "planos"])).toBe("usuários, negociações e planos");
  });
});

describe("nomeRepetido", () => {
  const existentes = [
    { id: "carro_reserva_15_dias", nome: "Carro Reserva +15 dias" },
    { id: "vidros", nome: "Proteção de Vidros" },
  ];

  it("ignora maiúscula, acento e espaço sobrando", () => {
    expect(nomeParaComparar("  Proteção   de VIDROS ")).toBe("protecao de vidros");
    expect(nomeRepetido(" protecao  de vidros ", existentes)).toBe(true);
    expect(nomeRepetido("CARRO RESERVA +15 DIAS", existentes)).toBe(true);
  });

  it("trata números diferentes como nomes diferentes", () => {
    expect(nomeRepetido("Carro Reserva +30 dias", existentes)).toBe(false);
  });

  it("ignora o próprio adicional ao editar", () => {
    expect(nomeRepetido("proteção de vidros", existentes, "vidros")).toBe(false);
    expect(nomeRepetido("proteção de vidros", existentes, "carro_reserva_15_dias")).toBe(true);
  });

  it("aceita nome novo", () => {
    expect(nomeRepetido("Assistência 24h", existentes)).toBe(false);
    expect(nomeRepetido("Assistência 24h", [])).toBe(false);
  });
});
