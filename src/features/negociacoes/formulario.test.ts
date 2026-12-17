import { describe, expect, it } from "vitest";
import {
  errosQueContinuam,
  validarCliente,
  validarVeiculoDaNegociacao,
  VEICULO_VAZIO,
  type ErrosDoFormulario,
} from "./formulario";

describe("errosQueContinuam", () => {
  const mostrados: ErrosDoFormulario = { nome: "Informe o nome do cliente.", celular: "Informe o celular." };

  it("o erro some assim que o campo fica certo", () => {
    const atuais = validarCliente({ nome: "Ana Souza", celular: "", email: "" });
    expect(errosQueContinuam(mostrados, atuais)).toEqual({ celular: "Informe o celular." });
  });

  it("some de todos quando tudo fica certo", () => {
    const atuais = validarCliente({ nome: "Ana Souza", celular: "(11) 99999-9999", email: "" });
    expect(errosQueContinuam(mostrados, atuais)).toEqual({});
  });

  it("não acusa campo que não tinha erro ao enviar", () => {
    const atuais = validarCliente({ nome: "Ana Souza", celular: "(11) 99999-9999", email: "ana@" });
    expect(errosQueContinuam(mostrados, atuais)).toEqual({});
  });

  it("mostra a mensagem de agora quando o campo continua errado de outro jeito", () => {
    const atuais = validarCliente({ nome: "", celular: "(11) 9999", email: "" });
    expect(errosQueContinuam(mostrados, atuais).celular).toMatch(/Celular inválido/);
  });

  it("antes de enviar, nada aparece", () => {
    expect(errosQueContinuam({}, validarCliente({ nome: "", celular: "", email: "" }))).toEqual({});
  });
});

describe("validarVeiculoDaNegociacao", () => {
  const agora = new Date("2027-01-01T02:30:00Z");
  const veiculo = { ...VEICULO_VAZIO, marca: "Fiat", modelo: "Uno", valor: 3_000_000 };

  it("aceita o próximo ano pela data de São Paulo", () => {
    expect(validarVeiculoDaNegociacao({ ...veiculo, ano: "2027" }, undefined, agora).ano).toBeUndefined();
  });

  it("recusa ano depois do próximo", () => {
    expect(validarVeiculoDaNegociacao({ ...veiculo, ano: "2028" }, undefined, agora).ano).toContain("1900 e 2027");
  });

  it("ano em branco continua valendo", () => {
    expect(validarVeiculoDaNegociacao({ ...veiculo, ano: "" }, undefined, agora).ano).toBeUndefined();
  });

  it("recusa valor FIPE zero", () => {
    expect(validarVeiculoDaNegociacao({ ...veiculo, valor: 0 }, undefined, agora).valor).toBe(
      "O valor FIPE precisa ser maior que zero.",
    );
  });
});
