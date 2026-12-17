import { describe, expect, it } from "vitest";
import { caminhoDeVolta, DESTINO_PADRAO } from "./caminhoDeVolta";

describe("caminho de volta depois de entrar", () => {
  it.each([
    ["/inicio", "/inicio"],
    ["/negociacoes/funil", "/negociacoes/funil"],
    ["/cotacoes?pagina=2#topo", "/cotacoes?pagina=2#topo"],
    ["/configuracao/../inicio", "/inicio"],
  ])("aceita caminho interno %s", (entrada, esperado) => {
    expect(caminhoDeVolta(entrada)).toBe(esperado);
  });

  it.each([
    [null],
    [undefined],
    [""],
    ["inicio"],
    ["https://exemplo.com"],
    ["//exemplo.com"],
    ["/\\exemplo.com"],
    ["/\texemplo.com"],
    ["/\n/exemplo.com"],
    ["javascript:alert(1)"],
    ["/entrar"],
    ["/entrar?volta=/inicio"],
    ["/api/sessao"],
  ])("ignora %s", (entrada) => {
    expect(caminhoDeVolta(entrada)).toBe(DESTINO_PADRAO);
  });
});
