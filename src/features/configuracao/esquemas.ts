import { z } from "zod";
import { celularValido, digitosDoCelular, LIMITE_CENTAVOS } from "@/features/negociacoes/campos";
import { NOMES_DOS_ESTADOS } from "@/features/negociacoes/estados";

const nome = z
  .string({ error: "Informe o nome." })
  .trim()
  .min(1, "Informe o nome.")
  .max(120, "Nome muito longo.");

const id = z.string({ error: "Item inválido." }).trim().min(1, "Item inválido.").max(120, "Item inválido.");

const semRepetir = (lista: string[]) => [...new Set(lista)].sort();

const ufs = z
  .array(
    z
      .string({ error: "Estado inválido." })
      .trim()
      .toUpperCase()
      .refine((uf) => uf in NOMES_DOS_ESTADOS, "Estado inválido."),
    { error: "Escolha os estados." },
  )
  .transform(semRepetir);

const textoOuNulo = z
  .string()
  .max(500, "Texto muito longo.")
  .nullish()
  .transform((valor) => {
    const limpo = valor?.trim() ?? "";
    return limpo === "" ? null : limpo;
  });

export const esquemaRegional = z.strictObject({ nome, ufs }, { error: "Envie nome e estados." });

export const esquemaBase = z.strictObject(
  {
    nome,
    publico: z.enum(["interno", "externo"], { error: "Escolha o público: interno ou externo." }),
    regionais: z
      .array(id, { error: "Escolha as regionais." })
      .transform(semRepetir)
      .refine((lista) => lista.length > 0, "Escolha pelo menos uma regional."),
  },
  { error: "Envie nome, público e regionais." },
);

export const esquemaServico = z.strictObject(
  {
    nome,
    tipo: z.enum(["assistencia", "beneficio"], { error: "Escolha o tipo: assistência ou benefício." }),
    descricao: textoOuNulo,
  },
  { error: "Envie nome, tipo e descrição." },
);

export const esquemaAdicional = z.strictObject(
  {
    nome,
    preco_centavos: z
      .number({ error: "Informe o preço." })
      .int("O preço precisa estar em centavos inteiros.")
      .min(0, "O preço não pode ser negativo.")
      .max(LIMITE_CENTAVOS, "O preço passa do limite aceito."),
    conflita_com: z.array(id, { error: "Escolha os conflitos." }).transform(semRepetir),
    aplicar_nos_planos: z.boolean({ error: "Diga se o preço vale nos planos." }),
  },
  { error: "Envie nome, preço, conflitos e se aplica nos planos." },
);

export const esquemaUsuario = z.strictObject(
  {
    nome: z
      .string({ error: "Informe o nome." })
      .trim()
      .min(2, "Informe o nome.")
      .max(120, "Nome muito longo."),
    whatsapp: z
      .string({ error: "Informe o WhatsApp." })
      .refine(celularValido, "WhatsApp inválido. Use DDD e número, como (11) 99999-9999.")
      .transform(digitosDoCelular),
    base_id: z.string({ error: "Escolha a base." }).trim().min(1, "Escolha a base."),
    papel: z.enum(["vendedor", "admin"], { error: "Escolha o papel: vendedor ou admin." }),
    ativo: z.boolean({ error: "Diga se o acesso está ativo." }),
  },
  { error: "Envie nome, WhatsApp, base, papel e ativo." },
);

export function errosPorCampo(resultado: z.ZodSafeParseResult<unknown>): Record<string, string> {
  if (resultado.success) return {};
  const erros: Record<string, string> = {};
  for (const problema of resultado.error.issues) {
    const campo = String(problema.path[0] ?? "");
    if (!(campo in erros)) erros[campo] = problema.message;
  }
  return erros;
}
