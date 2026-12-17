/*
 * Tabela FIPE (fipe.parallelum.com.br). A API libera o acesso direto do navegador
 * (access-control-allow-origin: *), então a chamada sai daqui, sem passar pelo nosso servidor,
 * e cada pessoa usa o próprio limite diário (500 consultas por endereço).
 * Instância própria do Axios, sem cookies e sem o interceptor do /api.
 * A FIPE é uma ajuda, nunca uma trava: qualquer falha vira ErroApi "fipe_indisponivel".
 */
import axios from "axios";
import type { TipoVeiculo } from "@/domain/cotacao/tipos";
import { ErroApi } from "./http";

export interface ItemFipe {
  code: string;
  name: string;
}

export interface ValorFipe {
  price: string;
  brand: string;
  model: string;
  modelYear: number;
  fuel: string;
  codeFipe: string;
  referenceMonth: string;
}

/** Ano que a FIPE usa para "zero km". */
export const ANO_ZERO_KM = 32000;

export const MENSAGEM_FIPE_FORA = "A FIPE não respondeu. Digite os dados do veículo.";

const TIPO_NA_FIPE: Record<TipoVeiculo, string> = {
  carro: "cars",
  moto: "motorcycles",
  caminhao: "trucks",
};

const fipe = axios.create({
  baseURL: "https://fipe.parallelum.com.br/api/v2",
  timeout: 15_000,
  withCredentials: false,
});

async function pedir<T>(caminho: string): Promise<T> {
  try {
    const { data } = await fipe.get<T>(caminho);
    return data;
  } catch {
    throw new ErroApi(null, { codigo: "fipe_indisponivel", mensagem: MENSAGEM_FIPE_FORA });
  }
}

const seg = encodeURIComponent;

export const fipeService = {
  marcas: (tipo: TipoVeiculo) => pedir<ItemFipe[]>(`/${TIPO_NA_FIPE[tipo]}/brands`),

  modelos: (tipo: TipoVeiculo, marca: string) =>
    pedir<ItemFipe[]>(`/${TIPO_NA_FIPE[tipo]}/brands/${seg(marca)}/models`),

  anos: (tipo: TipoVeiculo, marca: string, modelo: string) =>
    pedir<ItemFipe[]>(`/${TIPO_NA_FIPE[tipo]}/brands/${seg(marca)}/models/${seg(modelo)}/years`),

  valor: (tipo: TipoVeiculo, marca: string, modelo: string, ano: string) =>
    pedir<ValorFipe>(`/${TIPO_NA_FIPE[tipo]}/brands/${seg(marca)}/models/${seg(modelo)}/years/${seg(ano)}`),
};
