import { describe, expect, it } from "vitest";
import { codigoValido, mensagemParaOCliente, mensagemParaOVendedor } from "./textos";
import { linkDoWhatsApp, numeroParaWhatsApp } from "./whatsapp";

describe("número do WhatsApp", () => {
  it("10 dígitos (fixo com DDD): ganha o 55", () => {
    expect(numeroParaWhatsApp("1133334444")).toBe("551133334444");
  });

  it("11 dígitos (celular com DDD): ganha o 55", () => {
    expect(numeroParaWhatsApp("11999998888")).toBe("5511999998888");
  });

  it("12 e 13 dígitos começando por 55: não repete o 55", () => {
    expect(numeroParaWhatsApp("551133334444")).toBe("551133334444");
    expect(numeroParaWhatsApp("5511999998888")).toBe("5511999998888");
  });

  it("DDD 55 (RS): 10 e 11 dígitos também recebem o 55 do país", () => {
    expect(numeroParaWhatsApp("55999998888")).toBe("5555999998888");
    expect(numeroParaWhatsApp("5533334444")).toBe("555533334444");
    // E com o 55 do país já na frente, fica como está.
    expect(numeroParaWhatsApp("5555999998888")).toBe("5555999998888");
  });

  it("tira tudo que não é número", () => {
    expect(numeroParaWhatsApp("(11) 99999-8888")).toBe("5511999998888");
    expect(numeroParaWhatsApp("+55 (11) 99999-8888")).toBe("5511999998888");
  });

  it("outros tamanhos, ou 12 e 13 sem o 55: null", () => {
    expect(numeroParaWhatsApp("")).toBeNull();
    expect(numeroParaWhatsApp("999998888")).toBeNull();
    expect(numeroParaWhatsApp("441133334444")).toBeNull();
    expect(numeroParaWhatsApp("4411999998888")).toBeNull();
    expect(numeroParaWhatsApp("55119999988887")).toBeNull();
  });

  it("link com a mensagem codificada", () => {
    expect(linkDoWhatsApp("11999998888", "Olá! nº 000123 & tal")).toBe(
      "https://wa.me/5511999998888?text=Ol%C3%A1!%20n%C2%BA%20000123%20%26%20tal",
    );
    expect(linkDoWhatsApp("123", "oi")).toBeNull();
  });
});

describe("mensagens", () => {
  it("do cliente para o vendedor cita o número da proposta", () => {
    expect(mensagemParaOVendedor(123)).toContain("nº 000123");
  });

  it("do vendedor para o cliente: nome, veículo, link e validade", () => {
    const texto = mensagemParaOCliente({
      nomeDoCliente: "Maria",
      veiculo: "Hyundai Creta 2018",
      link: "https://exemplo.com/proposta/abc",
      validaAte: "2026-12-21",
    });
    expect(texto).toContain("Maria");
    expect(texto).toContain("Hyundai Creta 2018");
    expect(texto).toContain("https://exemplo.com/proposta/abc");
    expect(texto).toContain("21/12/2026");
  });
});

describe("código público", () => {
  it("só 64 caracteres hexadecimais", () => {
    expect(codigoValido("a".repeat(64))).toBe(true);
    expect(codigoValido("0123456789abcdef".repeat(4))).toBe(true);
    expect(codigoValido("a".repeat(63))).toBe(false);
    expect(codigoValido("a".repeat(65))).toBe(false);
    expect(codigoValido("g".repeat(64))).toBe(false);
    expect(codigoValido(`${"a".repeat(60)}-abc`)).toBe(false);
    expect(codigoValido("../../etc")).toBe(false);
  });
});
