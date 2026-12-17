/*
 * Os 25 casos da contraprova, como dados. Usados pelo contraprova.test.ts (catálogo do dados.json)
 * e pelo script banco:conferir (catálogo lido do banco).
 * Resultados calculados por fora. Se algum divergir, o valor esperado NÃO muda: a regra é revista.
 */
import type { EntradaCotacao, ResultadoCotacao } from "../tipos";
import { diferencasCompletas, divergencias } from "./conferir";

export interface EsperadoContraprova {
  /** Campos que o resultado tem que ter (regra do toMatchObject). */
  campos?: Record<string, unknown>;
  /** Mensalidade original de cada plano que apareceu: exatamente estes planos. */
  mensalidades?: Record<string, number>;
  /** Mensalidade final de cada plano que apareceu: exatamente estes planos. */
  finais?: Record<string, number>;
  participacao_centavos?: number;
  /** O resultado tem que ser idêntico ao desta outra entrada. */
  igual_a?: EntradaCotacao;
}

export interface CasoContraprova {
  nome: string;
  entrada: EntradaCotacao;
  esperado: EsperadoContraprova;
}

const CLIO = { marca: "Renault", modelo: "Clio Authentique Hi-Flex 1.0 16V 5p", ano_modelo: 2006 };
const CLA = { marca: "Mercedes-Benz", modelo: "CLA-200 Urban 1.6 TB 16V/Flex Aut.", ano_modelo: 2014 };
const PULSE = { marca: "FIAT", modelo: "PULSE DRIVE 1.3 8V FLEX AUT.", ano_modelo: 2023 };
const FIESTA = { marca: "Ford", modelo: "Fiesta 1.0" };
const CB500F = { tipo: "moto" as const, marca: "Honda", modelo: "CB 500F", ano_modelo: 2018 };

function entrada(
  veiculo: Partial<EntradaCotacao>,
  uf: string | null,
  valor: number,
  extra: Partial<EntradaCotacao> = {},
): EntradaCotacao {
  return {
    base: "ligados-internos",
    data: "2026-12-14",
    tipo: "carro",
    marca: "",
    modelo: "",
    ...veiculo,
    uf,
    valor_fipe_centavos: valor,
    ...extra,
  };
}

const fiesta1993 = { essencial: 8990, principal: 12810 };

export const casosContraprova: CasoContraprova[] = [
  {
    nome: "1. PR, CLIO, 1500001: início da 2ª faixa",
    entrada: entrada(CLIO, "PR", 1500001),
    esperado: { mensalidades: { essencial: 9596, principal: 13806 }, participacao_centavos: 170000 },
  },
  {
    nome: "2. SP, CLIO, 15000000: exatamente no teto",
    entrada: entrada(CLIO, "SP", 15000000),
    esperado: { mensalidades: { essencial: 47350, principal: 52230 }, participacao_centavos: 1050000 },
  },
  {
    nome: "3. SP, CLIO, 15000001: acima do teto",
    entrada: entrada(CLIO, "SP", 15000001),
    esperado: {
      campos: { status: "fora_da_tabela", motivo: "acima_do_teto", teto_centavos: 15000000 },
    },
  },
  {
    nome: "4. SP, CLA, 14000001 em 25/09: teto da tabela antiga",
    entrada: entrada(CLA, "SP", 14000001, { data: "2026-09-25" }),
    esperado: {
      campos: {
        status: "fora_da_tabela",
        tabela: "sudeste-2026-09-18",
        motivo: "acima_do_teto",
        teto_centavos: 14000000,
      },
    },
  },
  {
    nome: "5. SP, CLA, 14000001 hoje: cabe na tabela nova",
    entrada: entrada(CLA, "SP", 14000001),
    esperado: { mensalidades: { principal: 65430 }, participacao_centavos: 980000 },
  },
  {
    nome: "6. SP, CLA em 29/09: último dia da tabela antiga",
    entrada: entrada(CLA, "SP", 9236100, { data: "2026-09-29" }),
    esperado: { mensalidades: { principal: 48240 } },
  },
  {
    nome: "7. SP, CLA em 30/09: primeiro dia da tabela nova",
    entrada: entrada(CLA, "SP", 9236100, { data: "2026-09-30" }),
    esperado: { mensalidades: { principal: 49740 } },
  },
  {
    nome: "8. SP, CLA em 18/09: primeiro dia da tabela antiga",
    entrada: entrada(CLA, "SP", 9236100, { data: "2026-09-18" }),
    esperado: { mensalidades: { principal: 48240 } },
  },
  {
    nome: "9. SP, CLA em 17/09: nenhuma tabela vigente",
    entrada: entrada(CLA, "SP", 9236100, { data: "2026-09-17" }),
    esperado: { campos: { status: "erro", codigo: "sem_tabela_vigente" } },
  },
  {
    nome: "10. PR, CLIO em 29/09: o Sul só tem tabela desde 30/09",
    entrada: entrada(CLIO, "PR", 1500000, { data: "2026-09-29" }),
    esperado: { campos: { status: "erro", codigo: "sem_tabela_vigente" } },
  },
  {
    nome: "11. SP, PULSE em 25/09: caminhonete na lista antiga, só Principal",
    entrada: entrada(PULSE, "SP", 8000000, { data: "2026-09-25" }),
    esperado: {
      campos: { categoria: "caminhonete_especial" },
      mensalidades: { principal: 28840 },
      participacao_centavos: 560000,
    },
  },
  {
    nome: "12. SP, PULSE hoje: carro na lista nova",
    entrada: entrada(PULSE, "SP", 8000000),
    esperado: {
      campos: { categoria: "carro" },
      mensalidades: { essencial: 27505, principal: 32905 },
      participacao_centavos: 560000,
    },
  },
  {
    nome: "13. SP, Fiesta 1992: abaixo do ano mínimo",
    entrada: entrada({ ...FIESTA, ano_modelo: 1992 }, "SP", 1000000),
    esperado: { campos: { status: "fora_da_tabela", motivo: "ano_nao_coberto", cobre_desde: 1993 } },
  },
  {
    nome: "14. SP, Fiesta 1993: no ano mínimo",
    entrada: entrada({ ...FIESTA, ano_modelo: 1993 }, "SP", 1000000),
    esperado: { mensalidades: fiesta1993, participacao_centavos: 150000 },
  },
  {
    nome: "15. SP, Fiesta sem ano: não confere o ano mínimo",
    entrada: entrada({ ...FIESTA, ano_modelo: null }, "SP", 1000000),
    esperado: {
      mensalidades: fiesta1993,
      participacao_centavos: 150000,
      igual_a: entrada({ ...FIESTA, ano_modelo: 1993 }, "SP", 1000000),
    },
  },
  {
    nome: "16. SP, Ducato: van sem faixa",
    entrada: entrada(
      { marca: "Fiat", modelo: "DUCATO CARGO 2.2 DIESEL (E6)", ano_modelo: 2023 },
      "SP",
      9000000,
    ),
    esperado: { campos: { status: "fora_da_tabela", categoria: "van", motivo: "sem_faixa" } },
  },
  {
    nome: "17. SP, caminhão qualquer: direto para caminhão, sem faixa",
    entrada: entrada({ tipo: "caminhao", marca: "Qualquer", modelo: "Qualquer coisa" }, "SP", 9000000),
    esperado: { campos: { status: "fora_da_tabela", categoria: "caminhao", motivo: "sem_faixa" } },
  },
  {
    nome: "18. PE, CB 500F, 8000000: moto no teto",
    entrada: entrada(CB500F, "PE", 8000000),
    esperado: { mensalidades: { motocicleta: 37000 }, participacao_centavos: 500000 },
  },
  {
    nome: "19. PE, CB 500F, 8000001: moto acima do teto",
    entrada: entrada(CB500F, "PE", 8000001),
    esperado: {
      campos: { status: "fora_da_tabela", motivo: "acima_do_teto", teto_centavos: 8000000 },
    },
  },
  {
    nome: "20. 'sp' minúsculo, CLIO, 2580150: participação com meio centavo",
    entrada: entrada(CLIO, "sp", 2580150),
    esperado: { mensalidades: { essencial: 13630, principal: 17830 }, participacao_centavos: 180611 },
  },
  {
    nome: "21. PR, CLIO, 2580150, cupom 10",
    entrada: entrada(CLIO, "PR", 2580150, { cupom_pct: 10 }),
    esperado: { finais: { essencial: 9571, principal: 13712 } },
  },
  {
    nome: "22. SP, CLIO, 2580150, cupom 15 e vidros_75 no Essencial",
    entrada: entrada(CLIO, "SP", 2580150, { cupom_pct: 15, adicionais: { essencial: ["vidros_75"] } }),
    esperado: { finais: { essencial: 16686, principal: 15156 } },
  },
  {
    nome: "23. estado vazio: uf_obrigatoria",
    entrada: entrada(CLIO, "", 1500000),
    esperado: { campos: { status: "erro", codigo: "uf_obrigatoria" } },
  },
  {
    nome: "24. estado XX: uf_sem_regional",
    entrada: entrada(CLIO, "XX", 1500000),
    esperado: { campos: { status: "erro", codigo: "uf_sem_regional" } },
  },
  {
    nome: "25. base nao-existe: base_inexistente",
    entrada: entrada(CLIO, "SP", 1500000, { base: "nao-existe" }),
    esperado: { campos: { status: "erro", codigo: "base_inexistente" } },
  },
];

export type Cotador = (entrada: EntradaCotacao) => ResultadoCotacao | Promise<ResultadoCotacao>;

function porPlano(
  resultado: ResultadoCotacao,
  valor: (plano: { mensalidade_original_centavos: number; mensalidade_final_centavos: number }) => number,
): Record<string, number> | null {
  if (resultado.status !== "ok") return null;
  return Object.fromEntries(resultado.planos.map((p) => [p.plano, valor(p)]));
}

/** Confere um caso e devolve a lista do que divergiu (vazia quando bate). */
export async function conferirContraprova(caso: CasoContraprova, cotar: Cotador): Promise<string[]> {
  const resultado = await cotar(caso.entrada);
  const { campos, mensalidades, finais, participacao_centavos, igual_a } = caso.esperado;
  const problemas: string[] = [];

  const precisaOk = mensalidades !== undefined || finais !== undefined || participacao_centavos !== undefined;
  if (precisaOk && resultado.status !== "ok") {
    problemas.push(`resultado.status: esperado "ok", veio ${JSON.stringify(resultado.status)}`);
  }

  if (campos) problemas.push(...divergencias(resultado, campos));
  if (mensalidades) {
    const atuais = porPlano(resultado, (p) => p.mensalidade_original_centavos);
    if (atuais) problemas.push(...diferencasCompletas(atuais, mensalidades, "mensalidades"));
  }
  if (finais) {
    const atuais = porPlano(resultado, (p) => p.mensalidade_final_centavos);
    if (atuais) problemas.push(...diferencasCompletas(atuais, finais, "finais"));
  }
  if (participacao_centavos !== undefined && resultado.status === "ok") {
    problemas.push(
      ...divergencias(resultado.participacao.valor_centavos, participacao_centavos, "participacao"),
    );
  }
  if (igual_a) {
    problemas.push(...diferencasCompletas(resultado, await cotar(igual_a)));
  }

  return problemas;
}
