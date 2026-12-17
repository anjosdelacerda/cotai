import { describe, expect, it } from "vitest";
import { planoEscolhidoNoRetrato } from "./resumo";

const PLANOS = [
  { id: "essencial", nome: "Essencial", mensalidade_original_centavos: 15000, mensalidade_final_centavos: 13175 },
  { id: "principal", nome: "Principal", mensalidade_original_centavos: 20000, mensalidade_final_centavos: 20000 },
];

describe("planoEscolhidoNoRetrato", () => {
  it("devolve a mensalidade final (com adicionais e cupom), não a de tabela", () => {
    expect(planoEscolhidoNoRetrato(PLANOS, "essencial")).toEqual({ nome: "Essencial", mensalidade_final_centavos: 13175 });
  });

  it("sem plano escolhido, null", () => {
    expect(planoEscolhidoNoRetrato(PLANOS, null)).toBeNull();
  });

  it("plano que não está no retrato ou retrato fora do formato, null", () => {
    expect(planoEscolhidoNoRetrato(PLANOS, "outro")).toBeNull();
    expect(planoEscolhidoNoRetrato(null, "essencial")).toBeNull();
    expect(planoEscolhidoNoRetrato([{ id: "essencial", nome: "X", mensalidade_final_centavos: "10" }], "essencial")).toBeNull();
  });
});
