import { describe, expect, it } from "vitest";
import { cotar } from "@/domain/cotacao/cotar";
import { catalogoReal } from "@/domain/cotacao/testes/dadosReais";
import type { EntradaCotacao } from "@/domain/cotacao/tipos";
import { montarRetrato } from "@/features/cotacoes/retrato";
import type { RetratoCotacao } from "@/features/cotacoes/types";
import { montarPropostaPublica, ordenarPlanos } from "./montar";
import type { PropostaPublica } from "./types";

const cliente = { nome: "Maria Souza", celular: "11987654321", email: "maria@exemplo.com.br" };
const base = { id: "ligados-internos", nome: "Ligados Internos" };
const cotadoPor = { id: "u-quem-cotou", nome: "Quem Cotou" };
const vendedor = { nome: "Vendedor Atual", whatsapp: "11977776666" };

function retratoCom(entrada: Partial<EntradaCotacao>): RetratoCotacao {
  const completa: EntradaCotacao = {
    data: "2026-12-14",
    base: "ligados-internos",
    uf: "SP",
    tipo: "carro",
    marca: "Hyundai",
    modelo: "Creta Attitude 1.6 16V Flex Aut.",
    ano_modelo: 2018,
    valor_fipe_centavos: 7_782_900,
    ...entrada,
  };
  const resultado = cotar(completa, catalogoReal);
  if (resultado.status === "erro") throw new Error(`cálculo com erro: ${resultado.mensagem}`);
  return montarRetrato({
    resultado,
    catalogo: catalogoReal,
    data: completa.data,
    cliente,
    veiculo: {
      tipo: completa.tipo,
      marca: completa.marca,
      modelo: completa.modelo,
      ano_modelo: completa.ano_modelo ?? null,
      valor_fipe_centavos: completa.valor_fipe_centavos,
      uf: completa.uf ?? null,
      placa: "QWE9R87",
    },
    base,
    cotadoPor,
  });
}

function proposta(retrato: RetratoCotacao, hoje = "2026-12-14"): PropostaPublica {
  return montarPropostaPublica({ numero: 123, retrato, vendedor, hoje });
}

function comPlanos(p: PropostaPublica) {
  if (p.conteudo.status !== "ok") throw new Error("esperado com planos");
  return p.conteudo;
}

/** Todos os nomes de campo do objeto, em qualquer profundidade. */
function chaves(valor: unknown): string[] {
  if (Array.isArray(valor)) return valor.flatMap(chaves);
  if (typeof valor !== "object" || valor === null) return [];
  return Object.entries(valor).flatMap(([chave, filho]) => [chave, ...chaves(filho)]);
}

describe("PropostaPublica", () => {
  it("não leva celular, e-mail, placa, ids internos, base, tabela, categoria, regional nem quem cotou", () => {
    const retrato = retratoCom({ plano: "principal", adicionais: { essencial: [] } });
    const p = proposta(retrato);
    const texto = JSON.stringify(p);

    for (const proibido of [
      cliente.celular,
      cliente.email,
      "QWE9R87",
      base.id,
      base.nome,
      cotadoPor.id,
      cotadoPor.nome,
      retrato.regional.id,
      retrato.regional.nome,
      retrato.tabela.id,
      retrato.tabela.nome,
    ]) {
      expect(texto).not.toContain(proibido);
    }
    const nomes = chaves(p);
    for (const campo of ["id", "celular", "email", "placa", "base", "tabela", "categoria", "regional", "cotado_por", "faixa", "motivo", "mensagem"]) {
      expect(nomes).not.toContain(campo);
    }
    expect(p.cliente).toEqual({ nome: "Maria Souza" });
    expect(p.vendedor).toEqual(vendedor);
    expect(p.veiculo).toEqual({
      marca: "Hyundai",
      modelo: "Creta Attitude 1.6 16V Flex Aut.",
      ano_modelo: 2018,
      valor_fipe_centavos: 7_782_900,
      estado: "São Paulo",
    });
  });

  it("valores vêm do retrato, sem recalcular", () => {
    const retrato = retratoCom({ plano: "essencial" });
    if (retrato.status !== "ok") throw new Error("esperado ok");
    // Um retrato adulterado: a proposta mostra o que está gravado, não um novo cálculo.
    const gravado = { ...retrato, planos: retrato.planos.map((pl) => ({ ...pl, mensalidade_final_centavos: 1 })) };
    expect(comPlanos(proposta(gravado)).planos.every((pl) => pl.mensalidade_final_centavos === 1)).toBe(true);
  });

  it("P01: participação de 7% da FIPE com o percentual do retrato", () => {
    const { participacao } = comPlanos(proposta(retratoCom({})));
    expect(participacao).toEqual({ valor_centavos: 544_803, bps: 700 });
  });

  it("ordem dos planos: o escolhido primeiro, os outros na ordem do retrato", () => {
    const retrato = retratoCom({ plano: "principal" });
    if (retrato.status !== "ok") throw new Error("esperado ok");
    const nomes = comPlanos(proposta(retrato)).planos.map((pl) => pl.nome);
    const doRetrato = retrato.planos.map((pl) => pl.nome);
    const escolhido = retrato.planos.find((pl) => pl.escolhido)?.nome;
    expect(nomes[0]).toBe(escolhido);
    expect(nomes.slice(1)).toEqual(doRetrato.filter((n) => n !== escolhido));
    expect(comPlanos(proposta(retrato)).planos[0].escolhido).toBe(true);
  });

  it("sem plano escolhido: a ordem do retrato", () => {
    const retrato = retratoCom({});
    if (retrato.status !== "ok") throw new Error("esperado ok");
    expect(comPlanos(proposta(retrato)).planos.map((pl) => pl.nome)).toEqual(retrato.planos.map((pl) => pl.nome));
  });

  it("ordenarPlanos não mexe na lista original", () => {
    const lista = [{ escolhido: false, n: 1 }, { escolhido: true, n: 2 }, { escolhido: false, n: 3 }];
    expect(ordenarPlanos(lista).map((p) => p.n)).toEqual([2, 1, 3]);
    expect(lista.map((p) => p.n)).toEqual([1, 2, 3]);
  });

  it("adesão por plano: cada plano mostra a sua, combinada ou de tabela", () => {
    const retrato = retratoCom({ plano: "essencial", adesoes: { essencial: 0 } });
    if (retrato.status !== "ok") throw new Error("esperado ok");
    const planos = comPlanos(proposta(retrato)).planos;
    const essencial = planos.find((pl) => pl.nome === retrato.planos.find((r) => r.id === "essencial")?.nome);
    const outro = planos.find((pl) => pl !== essencial);
    expect(essencial?.adesao_centavos).toBe(0);
    const outroNoRetrato = retrato.planos.find((r) => r.nome === outro?.nome);
    expect(outro?.adesao_centavos).toBe(outroNoRetrato?.adesao_final_centavos);
    expect(outro?.adesao_centavos).toBeGreaterThan(0);
  });

  it("cupom: percentual e desconto do retrato; só adicionais marcados, com o preço", () => {
    const retrato = retratoCom({ plano: "essencial", cupom_pct: 10, adicionais: { essencial: ["vidros_75"] } });
    if (retrato.status !== "ok") throw new Error("esperado ok");
    const noRetrato = retrato.planos.find((r) => r.id === "essencial");
    const essencial = comPlanos(proposta(retrato)).planos.find((pl) => pl.nome === noRetrato?.nome);
    expect(essencial?.cupom).toEqual({ pct: 10, desconto_centavos: noRetrato?.desconto_centavos });
    expect(essencial?.cupom?.desconto_centavos).toBeGreaterThan(0);
    expect(essencial?.mensalidade_final_centavos).toBe(noRetrato?.mensalidade_final_centavos);

    const marcados = noRetrato?.adicionais.filter((a) => a.marcado) ?? [];
    expect(marcados.length).toBeGreaterThan(0);
    expect(noRetrato?.adicionais.length).toBeGreaterThan(marcados.length);
    expect(essencial?.adicionais).toEqual(marcados.map((a) => ({ nome: a.nome, preco_centavos: a.preco_centavos })));
  });

  it("sem cupom: cupom null", () => {
    expect(comPlanos(proposta(retratoCom({}))).planos.every((pl) => pl.cupom === null)).toBe(true);
  });

  it("validade: válida no último dia, vencida no dia seguinte", () => {
    const retrato = retratoCom({});
    expect(retrato.valida_ate).toBe("2026-12-21");
    expect(proposta(retrato, "2026-12-21").vencida).toBe(false);
    expect(proposta(retrato, "2026-12-22").vencida).toBe(true);
  });

  it("sem ano e sem estado: ficam null", () => {
    const retrato = retratoCom({ ano_modelo: null });
    const p = proposta({ ...retrato, estado: { uf: null, nome: null } });
    expect(p.veiculo.ano_modelo).toBeNull();
    expect(p.veiculo.estado).toBeNull();
  });

  it("fora da tabela: sem planos, sem validade e sem o motivo interno", () => {
    const retrato = retratoCom({ valor_fipe_centavos: 15_000_001 });
    expect(retrato.status).toBe("fora_da_tabela");
    const p = proposta(retrato, "2027-06-01");
    expect(p.conteudo).toEqual({ status: "fora_da_tabela" });
    expect(p.valida_ate).toBeNull();
    expect(p.vencida).toBe(false);
    const texto = JSON.stringify(p);
    if (retrato.status === "fora_da_tabela") {
      expect(texto).not.toContain(retrato.motivo);
      expect(texto).not.toContain(retrato.mensagem);
    }
  });
});
