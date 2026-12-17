/*
 * Estado e conferência do formulário de cliente e veículo. Funções puras.
 * O servidor confere de novo (Zod); aqui é para o erro aparecer ao lado do campo, sem esperar.
 */
import { formatarReais } from "@/domain/cotacao/dinheiro";
import type { TipoVeiculo } from "@/domain/cotacao/tipos";
import {
  celularValido,
  digitosDoCelular,
  formatarPlaca,
  LIMITE_CENTAVOS,
  mascararCelular,
  normalizarPlaca,
  placaValida,
} from "./campos";
import type { BaseComRegionais, DadosCliente, DadosVeiculo } from "./types";

export interface EstadoCliente {
  nome: string;
  /** Com máscara. */
  celular: string;
  email: string;
}

/** Códigos da FIPE do que foi escolhido na lista. null = digitado à mão. */
export interface EscolhaFipe {
  marca: string | null;
  modelo: string | null;
  ano: string | null;
  /** O valor veio da FIPE (trocar a marca limpa). */
  valor: boolean;
  /** "Zero km Flex", "2022 Flex": o que a FIPE mostrou para o ano. */
  rotuloDoAno: string | null;
}

export interface EstadoVeiculo {
  tipo: TipoVeiculo;
  marca: string;
  modelo: string;
  ano: string;
  valor: number | null;
  uf: string;
  placa: string;
  fipe: EscolhaFipe;
}

export const FIPE_VAZIA: EscolhaFipe = { marca: null, modelo: null, ano: null, valor: false, rotuloDoAno: null };

export const CLIENTE_VAZIO: EstadoCliente = { nome: "", celular: "", email: "" };

export const VEICULO_VAZIO: EstadoVeiculo = {
  tipo: "carro",
  marca: "",
  modelo: "",
  ano: "",
  valor: null,
  uf: "",
  placa: "",
  fipe: FIPE_VAZIA,
};

export type CampoDoFormulario =
  | "base"
  | "nome"
  | "celular"
  | "email"
  | "tipo"
  | "marca"
  | "modelo"
  | "ano"
  | "valor"
  | "uf"
  | "placa"
  | "data";

/** Ordem da tela: o foco vai para o primeiro com erro. */
export const ORDEM_DOS_CAMPOS: CampoDoFormulario[] = [
  "nome",
  "celular",
  "email",
  "base",
  "data",
  "tipo",
  "marca",
  "modelo",
  "ano",
  "valor",
  "uf",
  "placa",
];

export type ErrosDoFormulario = Partial<Record<CampoDoFormulario, string>>;

export const idDoCampo = (campo: CampoDoFormulario) => `campo-${campo}`;

export function primeiroComErro(erros: ErrosDoFormulario): CampoDoFormulario | null {
  return ORDEM_DOS_CAMPOS.find((campo) => erros[campo] !== undefined) ?? null;
}

/**
 * Erros que continuam na tela: só os que apareceram ao tentar enviar e ainda valem com os valores de agora.
 * Assim o erro some assim que o campo fica certo, sem acusar campo que a pessoa ainda está preenchendo.
 */
export function errosQueContinuam(mostrados: ErrosDoFormulario, atuais: ErrosDoFormulario): ErrosDoFormulario {
  const continuam: ErrosDoFormulario = {};
  for (const campo of ORDEM_DOS_CAMPOS) {
    const atual = atuais[campo];
    if (mostrados[campo] !== undefined && atual !== undefined) continuam[campo] = atual;
  }
  return continuam;
}

export const AVISO_SEM_ANO = "Sem o ano, não dá para confirmar se este veículo é aceito.";

/** Estados que a base atende, pelas regionais dela. */
export function ufsDaBase(base: BaseComRegionais | undefined): string[] {
  return base ? [...new Set(base.regionais.flatMap((r) => r.ufs))].sort() : [];
}

/** R2: sem estado, só se a base atende uma única regional. */
export function estadoObrigatorio(base: BaseComRegionais | undefined): boolean {
  return (base?.regionais.length ?? 0) !== 1;
}

export function validarCliente(cliente: EstadoCliente): ErrosDoFormulario {
  const erros: ErrosDoFormulario = {};
  if (cliente.nome.trim().length < 2) erros.nome = "Informe o nome do cliente.";
  if (cliente.celular.trim() === "") erros.celular = "Informe o celular.";
  else if (!celularValido(cliente.celular)) erros.celular = "Celular inválido. Use DDD e número, como (11) 99999-9999.";
  const email = cliente.email.trim();
  if (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) erros.email = "E-mail inválido.";
  return erros;
}

export function validarVeiculo(veiculo: EstadoVeiculo, base: BaseComRegionais | undefined): ErrosDoFormulario {
  const erros: ErrosDoFormulario = {};
  if (veiculo.marca.trim() === "") erros.marca = "Informe a marca.";
  if (veiculo.modelo.trim() === "") erros.modelo = "Informe o modelo.";

  const ano = veiculo.ano.trim();
  if (ano !== "" && !(/^\d{4}$/.test(ano) && Number(ano) >= 1900 && Number(ano) <= 2100)) {
    erros.ano = "Informe um ano com 4 dígitos, entre 1900 e 2100, ou deixe em branco.";
  }

  if (veiculo.valor === null) erros.valor = "Informe o valor FIPE.";
  else if (veiculo.valor > LIMITE_CENTAVOS) {
    erros.valor = `O valor FIPE passa do limite aceito (${formatarReais(LIMITE_CENTAVOS)}).`;
  }

  const ufs = ufsDaBase(base);
  if (veiculo.uf === "") {
    if (estadoObrigatorio(base)) erros.uf = "Escolha o estado de circulação.";
  } else if (base && !ufs.includes(veiculo.uf)) {
    erros.uf = "Esta base não atende esse estado. Escolha outro estado ou outra base.";
  }

  if (veiculo.placa.trim() !== "" && !placaValida(veiculo.placa)) {
    erros.placa = "Placa inválida. Use ABC-1234 ou ABC1D23.";
  }
  return erros;
}

export function paraDadosCliente(cliente: EstadoCliente): DadosCliente {
  const email = cliente.email.trim();
  return { nome: cliente.nome.trim(), celular: digitosDoCelular(cliente.celular), email: email === "" ? null : email };
}

export function paraDadosVeiculo(veiculo: EstadoVeiculo): DadosVeiculo {
  const placa = normalizarPlaca(veiculo.placa);
  return {
    tipo: veiculo.tipo,
    marca: veiculo.marca.trim(),
    modelo: veiculo.modelo.trim(),
    ano_modelo: veiculo.ano.trim() === "" ? null : Number(veiculo.ano),
    valor_fipe_centavos: veiculo.valor ?? 0,
    uf: veiculo.uf === "" ? null : veiculo.uf,
    placa: placa === "" ? null : placa,
  };
}

export function estadoDoCliente(cliente: DadosCliente): EstadoCliente {
  return { nome: cliente.nome, celular: mascararCelular(cliente.celular), email: cliente.email ?? "" };
}

export function estadoDoVeiculo(veiculo: DadosVeiculo): EstadoVeiculo {
  return {
    tipo: veiculo.tipo,
    marca: veiculo.marca,
    modelo: veiculo.modelo,
    ano: veiculo.ano_modelo === null ? "" : String(veiculo.ano_modelo),
    valor: veiculo.valor_fipe_centavos,
    uf: veiculo.uf ?? "",
    placa: veiculo.placa ? formatarPlaca(veiculo.placa) : "",
    fipe: FIPE_VAZIA,
  };
}
