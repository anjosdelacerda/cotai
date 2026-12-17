import { describe, expect, it } from "vitest";
import { acharPeloNome, chaveDeBusca, combina, filtrarEstados, filtrarPorNome } from "./busca";

const MODELOS = [
  { name: "CLA-200 Urban 1.6 TB 16V Aut." },
  { name: "CLA-250 Vision 2.0 TB 16V Aut." },
  { name: "C-180 Avantgarde 1.6 TB" },
  { name: "GLA 200 Advance 1.6 TB" },
];
const nome = (m: { name: string }) => m.name;

describe("chaveDeBusca", () => {
  it("ignora maiúscula, acento, espaço, traço, ponto e barra", () => {
    expect(chaveDeBusca("CLA-200 Urban 1.6")).toBe("cla200urban16");
    expect(chaveDeBusca("Citroën C4/Picasso")).toBe("citroenc4picasso");
    expect(chaveDeBusca("São Paulo")).toBe("saopaulo");
  });
});

describe("combina", () => {
  it.each(["cla 200", "CLA200", "cla-200", "cla.200", "urban cla200", "200 URBAN cla", "clá 200"])(
    "%j acha o CLA-200 Urban",
    (busca) => {
      expect(combina("CLA-200 Urban 1.6 TB 16V Aut.", busca)).toBe(true);
    },
  );

  it("todas as palavras precisam aparecer", () => {
    expect(combina("CLA-200 Urban 1.6 TB 16V Aut.", "cla 200 vision")).toBe(false);
  });
});

describe("filtrarPorNome", () => {
  it("'cla 200' acha só o CLA-200", () => {
    expect(filtrarPorNome(MODELOS, "cla 200", nome).map(nome)).toEqual(["CLA-200 Urban 1.6 TB 16V Aut."]);
  });

  it("'urban cla200' também acha", () => {
    expect(filtrarPorNome(MODELOS, "urban cla200", nome).map(nome)).toEqual(["CLA-200 Urban 1.6 TB 16V Aut."]);
  });

  it("quem começa com o digitado vem primeiro", () => {
    expect(filtrarPorNome(MODELOS, "200", nome).map(nome)).toEqual([
      "CLA-200 Urban 1.6 TB 16V Aut.",
      "GLA 200 Advance 1.6 TB",
    ]);
    expect(filtrarPorNome(MODELOS, "c", nome).map(nome)[0]).toBe("CLA-200 Urban 1.6 TB 16V Aut.");
  });

  it("busca vazia mostra a lista até o limite", () => {
    expect(filtrarPorNome(MODELOS, "  ", nome, 2)).toHaveLength(2);
  });
});

describe("acharPeloNome", () => {
  it("o nome inteiro digitado vale como escolhido, mesmo sem traço e ponto", () => {
    expect(acharPeloNome(MODELOS, "cla 200 urban 16 tb 16v aut", nome)?.name).toBe("CLA-200 Urban 1.6 TB 16V Aut.");
    expect(acharPeloNome([{ name: "Mercedes-Benz" }], "mercedes benz", nome)?.name).toBe("Mercedes-Benz");
  });

  it("parte do nome não vale", () => {
    expect(acharPeloNome(MODELOS, "cla 200", nome)).toBeNull();
    expect(acharPeloNome(MODELOS, "", nome)).toBeNull();
    expect(acharPeloNome(undefined, "cla", nome)).toBeNull();
  });
});

describe("filtrarEstados", () => {
  const ESTADOS = [
    { uf: "ES", nome: "Espírito Santo" },
    { uf: "MG", nome: "Minas Gerais" },
    { uf: "RJ", nome: "Rio de Janeiro" },
    { uf: "SP", nome: "São Paulo" },
  ];

  it.each(["sp", "SP", " Sp "])("sigla exata %j mostra só São Paulo", (busca) => {
    expect(filtrarEstados(ESTADOS, busca).map((e) => e.uf)).toEqual(["SP"]);
  });

  it.each(["são p", "sao paulo", "paulo"])("%j acha São Paulo pelo nome", (busca) => {
    expect(filtrarEstados(ESTADOS, busca).map((e) => e.uf)).toEqual(["SP"]);
  });

  it("sigla exata não mistura estados que combinam pelo nome", () => {
    expect(filtrarEstados(ESTADOS, "es").map((e) => e.uf)).toEqual(["ES"]);
  });

  it("'rio' acha o Rio de Janeiro", () => {
    expect(filtrarEstados(ESTADOS, "rio").map((e) => e.uf)).toEqual(["RJ"]);
  });

  it("sem busca, todos", () => {
    expect(filtrarEstados(ESTADOS, "")).toHaveLength(4);
  });

  it("nada combina, lista vazia", () => {
    expect(filtrarEstados(ESTADOS, "xyz")).toEqual([]);
  });
});
