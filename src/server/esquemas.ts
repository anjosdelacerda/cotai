/*
 * Esquemas Zod das rotas de negociação e cotação. As mensagens vão direto para a tela.
 * As regras de negócio (cupom válido, adesão de zero para cima, data existente) ficam no domínio.
 */
import "server-only";
import { z } from "zod";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import {
  celularValido,
  digitosDoCelular,
  LIMITE_CENTAVOS,
  normalizarPlaca,
  placaValida,
} from "@/features/negociacoes/campos";
import { ETAPAS } from "@/features/funil/types";
import { ROTULO_DA_ETAPA, type EtapaFunil } from "@/features/negociacoes/types";

const textoOuNulo = z
  .string()
  .nullish()
  .transform((valor) => {
    const limpo = valor?.trim() ?? "";
    return limpo === "" ? null : limpo;
  });

export const esquemaValorFipe = z
  .number({ error: "Informe o valor FIPE." })
  .int("O valor FIPE precisa estar em centavos inteiros.")
  .min(0, "O valor FIPE não pode ser negativo.")
  .max(LIMITE_CENTAVOS, `O valor FIPE passa do limite aceito (${formatarReais(LIMITE_CENTAVOS)}).`);

export const esquemaTipo = z.enum(["carro", "moto", "caminhao"], {
  error: "Escolha o tipo do veículo: carro, moto ou caminhão.",
});

export const esquemaCliente = z.object({
  nome: z.string({ error: "Informe o nome do cliente." }).trim().min(2, "Informe o nome do cliente.").max(120, "Nome muito longo."),
  celular: z
    .string({ error: "Informe o celular." })
    .refine(celularValido, "Celular inválido. Use DDD e número, como (11) 99999-9999.")
    .transform(digitosDoCelular),
  email: textoOuNulo.refine(
    (email) => email === null || (email.length <= 320 && z.email().safeParse(email).success),
    "E-mail inválido.",
  ),
});

export const esquemaVeiculo = z.object({
  tipo: esquemaTipo,
  marca: z.string({ error: "Informe a marca." }).trim().min(1, "Informe a marca.").max(120, "Marca muito longa."),
  modelo: z.string({ error: "Informe o modelo." }).trim().min(1, "Informe o modelo.").max(200, "Modelo muito longo."),
  ano_modelo: z
    .number()
    .int("Ano inválido.")
    .min(1900, "Informe um ano entre 1900 e 2100.")
    .max(2100, "Informe um ano entre 1900 e 2100.")
    .nullish()
    .transform((ano) => ano ?? null),
  valor_fipe_centavos: esquemaValorFipe,
  uf: textoOuNulo
    .transform((uf) => (uf === null ? null : uf.toUpperCase()))
    .refine((uf) => uf === null || /^[A-Z]{2}$/.test(uf), "Estado inválido."),
  placa: textoOuNulo
    .transform((placa) => (placa === null ? null : normalizarPlaca(placa)))
    .refine((placa) => placa === null || placaValida(placa), "Placa inválida. Use ABC-1234 ou ABC1D23."),
});

export const esquemaNovaNegociacao = z.object({
  base: z.string({ error: "Escolha a base." }).trim().min(1, "Escolha a base."),
  cliente: esquemaCliente,
  veiculo: esquemaVeiculo,
});

export const esquemaCorrecaoNegociacao = z
  .object({
    base: z.string().trim().min(1, "Escolha a base.").optional(),
    cliente: esquemaCliente.optional(),
    veiculo: esquemaVeiculo.optional(),
  })
  .refine((c) => c.base !== undefined || c.cliente !== undefined || c.veiculo !== undefined, "Nada para corrigir.");

/** Ajustes da cotação. Campos de preço que vierem a mais são descartados pelo Zod. */
const camposDeAjuste = {
  plano: z.string().nullish(),
  adicionais: z.record(z.string(), z.array(z.string())).nullish(),
  adesoes: z.record(z.string(), z.number()).nullish(),
  cupom_pct: z.number().nullish(),
};

const semData = z.undefined({ error: "A data da cotação é sempre a de hoje. Não envie data." }).optional();

const camposDoVeiculoParaCalculo = {
  base: z.string({ error: "Escolha a base." }),
  uf: z.string().nullish(),
  tipo: esquemaTipo,
  marca: z.string({ error: "Informe a marca." }),
  modelo: z.string({ error: "Informe o modelo." }),
  ano_modelo: z.number().nullish(),
  valor_fipe_centavos: esquemaValorFipe,
};

export const esquemaCalculo = z.object({ ...camposDoVeiculoParaCalculo, ...camposDeAjuste, data: semData });

export const esquemaSimulacao = z.object({
  ...camposDoVeiculoParaCalculo,
  ...camposDeAjuste,
  data: z.string({ error: "Informe a data da simulação." }),
});

export const esquemaGerar = z.object({
  negociacao_id: z.uuid("Negociação inválida."),
  ...camposDeAjuste,
  data: semData,
});

export const esquemaId = z.uuid();

const NOMES_DAS_ETAPAS = ETAPAS.map((etapa) => ROTULO_DA_ETAPA[etapa]).join(", ");

export const esquemaMudarEtapa = z.strictObject(
  {
    etapa: z.enum(ETAPAS as [EtapaFunil, ...EtapaFunil[]], {
      error: `Etapa inválida. Use uma destas: ${NOMES_DAS_ETAPAS}.`,
    }),
  },
  { error: "Envie só a etapa." },
);
