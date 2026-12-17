import { describe, expect, it } from "vitest";
import { errosQueContinuam, validarCliente, type ErrosDoFormulario } from "./formulario";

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
