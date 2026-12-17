import { describe, expect, it } from "vitest";
import { errosPorCampo, esquemaAdicional, esquemaBase, esquemaRegional, esquemaServico, esquemaUsuario } from "./esquemas";

describe("validações da configuração", () => {
  it("regional: nome obrigatório e estados válidos, sem repetir", () => {
    expect(esquemaRegional.parse({ nome: " Sul ", ufs: ["pr", "SC", "PR"] })).toEqual({ nome: "Sul", ufs: ["PR", "SC"] });
    expect(errosPorCampo(esquemaRegional.safeParse({ nome: " ", ufs: [] }))).toEqual({ nome: "Informe o nome." });
    expect(errosPorCampo(esquemaRegional.safeParse({ nome: "Sul", ufs: ["XX"] })).ufs).toBe("Estado inválido.");
  });

  it("campo a mais é recusado", () => {
    expect(esquemaRegional.safeParse({ nome: "Sul", ufs: [], id: "outro" }).success).toBe(false);
  });

  it("base: público interno ou externo e pelo menos uma regional", () => {
    expect(esquemaBase.parse({ nome: "Base", publico: "externo", regionais: ["sul", "sul"] }).regionais).toEqual(["sul"]);
    const erros = errosPorCampo(esquemaBase.safeParse({ nome: "Base", publico: "outro", regionais: [] }));
    expect(erros.publico).toMatch(/interno ou externo/);
    expect(erros.regionais).toBe("Escolha pelo menos uma regional.");
  });

  it("serviço: tipo assistência ou benefício; descrição vazia vira null", () => {
    expect(esquemaServico.parse({ nome: "Guincho", tipo: "assistencia", descricao: "  " }).descricao).toBeNull();
    expect(esquemaServico.safeParse({ nome: "Guincho", tipo: "outro", descricao: null }).success).toBe(false);
  });

  it("adicional: preço em centavos de zero para cima", () => {
    const valido = { nome: "Vidros", preco_centavos: 0, conflita_com: [], aplicar_nos_planos: true };
    expect(esquemaAdicional.safeParse(valido).success).toBe(true);
    expect(errosPorCampo(esquemaAdicional.safeParse({ ...valido, preco_centavos: -1 })).preco_centavos).toMatch(/negativo/);
    expect(errosPorCampo(esquemaAdicional.safeParse({ ...valido, preco_centavos: 10.5 })).preco_centavos).toMatch(/inteiros/);
  });

  it("usuário: WhatsApp com DDD, guardado sem o 55", () => {
    const dados = { nome: "Ana", whatsapp: "(11) 99999-8888", base_id: "b", papel: "vendedor", ativo: true };
    expect(esquemaUsuario.parse(dados).whatsapp).toBe("11999998888");
    expect(esquemaUsuario.parse({ ...dados, whatsapp: "+55 11 99999-8888" }).whatsapp).toBe("11999998888");
    expect(errosPorCampo(esquemaUsuario.safeParse({ ...dados, whatsapp: "9999" })).whatsapp).toMatch(/WhatsApp inválido/);
    expect(esquemaUsuario.safeParse({ ...dados, papel: "dono" }).success).toBe(false);
  });
});
