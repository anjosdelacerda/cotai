import { z } from "zod";
import { celularValido, digitosDoCelular, LIMITE_CENTAVOS } from "@/features/negociacoes/campos";
import { NOMES_DOS_ESTADOS } from "@/features/negociacoes/estados";
import { dataValida } from "@/domain/cotacao/datas";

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

const ordem = z
  .number({ error: "Informe a ordem." })
  .int("A ordem precisa ser um número inteiro.")
  .min(0, "A ordem não pode ser negativa.")
  .max(9999, "Ordem muito alta.");

const centavos = (rotulo: string) =>
  z
    .number({ error: `Informe ${rotulo}.` })
    .int(`${rotulo[0].toUpperCase()}${rotulo.slice(1)} precisa estar em centavos inteiros.`)
    .min(0, `${rotulo[0].toUpperCase()}${rotulo.slice(1)} não pode ser negativo.`)
    .max(LIMITE_CENTAVOS, `${rotulo[0].toUpperCase()}${rotulo.slice(1)} passa do limite aceito.`);

const data = (rotulo: string) =>
  z.string({ error: `Informe ${rotulo}.` }).refine(dataValida, `Informe ${rotulo} válida.`);

const semRepetirPor = <T>(chave: (item: T) => string) => (lista: T[]) =>
  new Set(lista.map(chave)).size === lista.length;

export const esquemaNovoPlano = z.strictObject(
  {
    nome,
    descricao: textoOuNulo,
    tipo_veiculo: z.enum(["carro", "moto", "caminhao"], { error: "Escolha o tipo de veículo." }),
    ordem,
  },
  { error: "Envie nome, descrição, tipo e ordem." },
);

export const esquemaDadosDoPlano = z.strictObject(
  {
    nome,
    descricao: textoOuNulo,
    ordem,
    regionais: z.array(id, { error: "Escolha as regionais." }).transform(semRepetir),
  },
  { error: "Envie nome, descrição, ordem e regionais. O tipo não muda." },
);

export const esquemaComposicao = z.strictObject(
  {
    servicos: z
      .array(z.strictObject({ servico_id: id, detalhe: textoOuNulo }), { error: "Envie os serviços." })
      .refine(semRepetirPor((s: { servico_id: string }) => s.servico_id), "Um serviço aparece duas vezes."),
    adicionais: z
      .array(z.strictObject({ adicional_id: id, preco_centavos: centavos("o preço") }), { error: "Envie os adicionais." })
      .refine(semRepetirPor((a: { adicional_id: string }) => a.adicional_id), "Um adicional aparece duas vezes."),
  },
  { error: "Envie serviços e adicionais." },
);

export const esquemaDadosDaTabela = z
  .strictObject(
    {
      nome,
      vigente_de: data("a data inicial"),
      vigente_ate: data("a data final").nullable(),
      adesao_padrao_centavos: centavos("a adesão padrão"),
      confirmado: z.boolean().default(false),
    },
    { error: "Envie nome, vigência e adesão padrão." },
  )
  .refine((t) => t.vigente_ate === null || t.vigente_ate >= t.vigente_de, {
    message: "A data final não pode ser antes da inicial.",
    path: ["vigente_ate"],
  });

export const esquemaParticipacao = z.discriminatedUnion(
  "tipo",
  [
    z.strictObject({ tipo: z.literal("fixa"), centavos: centavos("a participação") }),
    z.strictObject({
      tipo: z.literal("percentual"),
      bps: z
        .number({ error: "Informe o percentual." })
        .int("O percentual aceita até duas casas, como 7 ou 7,5.")
        .min(0, "O percentual não pode ser negativo.")
        .max(10_000, "O percentual vai até 100."),
    }),
  ],
  { error: "Escolha a participação: fixa ou percentual." },
);

export const esquemaFaixa = z.strictObject(
  {
    mensalidades: z.record(id, centavos("a mensalidade").nullable(), { error: "Envie as mensalidades." }),
    adesao_centavos: centavos("a adesão").nullable(),
    participacao: esquemaParticipacao,
    cobra_rastreador: z.boolean({ error: "Diga se exige rastreador." }),
    confirmado: z.boolean().default(false),
  },
  { error: "Envie mensalidades, adesão, participação e rastreador." },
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
