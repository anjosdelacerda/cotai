import { describe, expect, it } from "vitest";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import {
  agruparPorEtapa,
  cotacaoVencida,
  ehEtapa,
  etapaPadrao,
  outraEtapaComResultado,
  proximoPasso,
  filtrarNegociacoes,
  moverNaLista,
  perguntaAntesDeMover,
  planosParaVenda,
  PERGUNTA_VENDA_SEM_PLANO_ESCOLHIDO,
  PERGUNTA_VENDA_SEM_PLANOS,
  tempoDesde,
  textoDoTempoNaEtapa,
  textoDaMensalidade,
  vendedoresDaLista,
} from "./funil";
import { ETAPAS, type NegociacaoNoFunil } from "./types";

function negociacao(id: string, parcial: Partial<NegociacaoNoFunil> = {}): NegociacaoNoFunil {
  return {
    id,
    etapa: "novo_lead",
    etapa_mudou_em: "2026-12-17T12:00:00.000Z",
    proposta_enviada_em: null,
    cliente: { nome: "Maria Souza" },
    veiculo: { marca: "Hyundai", modelo: "Creta 1.6", ano_modelo: 2022, placa: "ABC1D23" },
    vendedor: { id: "v1", nome: "Ana" },
    ultima_cotacao: null,
    tem_cotacao_com_planos: false,
    ultima_com_planos_tem_plano: false,
    ...parcial,
  };
}

describe("filtrarNegociacoes", () => {
  const lista = [
    negociacao("a", { cliente: { nome: "João Ávila" } }),
    negociacao("b", { veiculo: { marca: "Mercedes-Benz", modelo: "CLA-200", ano_modelo: 2016, placa: "XYZ1234" } }),
    negociacao("c", { vendedor: { id: "v2", nome: "Bruno" } }),
  ];

  it("busca por cliente sem acento, por veículo sem traço e por placa com traço", () => {
    expect(filtrarNegociacoes(lista, "joao avila", null).map((n) => n.id)).toEqual(["a"]);
    expect(filtrarNegociacoes(lista, "cla 200", null).map((n) => n.id)).toEqual(["b"]);
    expect(filtrarNegociacoes(lista, "xyz-1234", null).map((n) => n.id)).toEqual(["b"]);
  });

  it("filtra por vendedor", () => {
    expect(filtrarNegociacoes(lista, "", "v2").map((n) => n.id)).toEqual(["c"]);
    expect(filtrarNegociacoes(lista, "", null)).toHaveLength(3);
  });

  it("vendedores da lista, sem repetir, em ordem alfabética", () => {
    expect(vendedoresDaLista(lista)).toEqual([
      { id: "v1", nome: "Ana" },
      { id: "v2", nome: "Bruno" },
    ]);
  });
});

describe("agruparPorEtapa", () => {
  it("todas as etapas aparecem, e a mais recente na etapa vem primeiro", () => {
    const colunas = agruparPorEtapa([
      negociacao("velha", { etapa: "venda", etapa_mudou_em: "2026-12-01T10:00:00.000Z" }),
      negociacao("nova", { etapa: "venda", etapa_mudou_em: "2026-12-16T10:00:00.000Z" }),
    ]);
    expect(Object.keys(colunas)).toEqual([...ETAPAS]);
    expect(colunas.venda.map((n) => n.id)).toEqual(["nova", "velha"]);
    expect(colunas.perdida).toEqual([]);
  });
});

describe("moverNaLista", () => {
  it("muda a etapa e a hora só da negociação movida", () => {
    const lista = [negociacao("a"), negociacao("b")];
    const movida = moverNaLista(lista, "a", "venda", "2026-12-17T13:00:00.000Z");
    expect(movida[0]).toMatchObject({ etapa: "venda", etapa_mudou_em: "2026-12-17T13:00:00.000Z" });
    expect(movida[1]).toBe(lista[1]);
  });

  it("mover para a mesma etapa não muda a hora", () => {
    const lista = [negociacao("a")];
    expect(moverNaLista(lista, "a", "novo_lead", "2026-12-17T13:00:00.000Z")[0]).toBe(lista[0]);
  });
});

describe("cartão", () => {
  const agora = new Date("2026-12-17T12:00:00.000Z").getTime();

  it("tempo na etapa", () => {
    expect(tempoDesde("2026-12-17T11:59:30.000Z", agora)).toBe("agora");
    expect(tempoDesde("2026-12-17T10:00:00.000Z", agora)).toBe("há 2 horas");
    expect(tempoDesde("2026-12-14T12:00:00.000Z", agora)).toBe("há 3 dias");
    expect(tempoDesde("2026-12-16T11:00:00.000Z", agora)).toBe("há 1 dia");
    expect(textoDoTempoNaEtapa("2026-12-17T11:59:30.000Z", agora)).toBe("Chegou agora nesta etapa");
    expect(textoDoTempoNaEtapa("2026-12-14T12:00:00.000Z", agora)).toBe("Nesta etapa há 3 dias");
  });

  it("mensalidade: sem cotação, fora da tabela, sem plano e com plano", () => {
    const base = { id: "c", numero: 1, criada_em: "2026-12-17T12:00:00Z", valida_ate: "2026-12-24" };
    expect(textoDaMensalidade(negociacao("a"))).toBe("Sem cotação ainda");
    expect(
      textoDaMensalidade(negociacao("a", { ultima_cotacao: { ...base, status: "fora_da_tabela", valida_ate: null, plano: null } })),
    ).toBe("Fora da tabela");
    expect(textoDaMensalidade(negociacao("a", { ultima_cotacao: { ...base, status: "ok", plano: null } }))).toBe(
      "Sem plano escolhido",
    );
    expect(
      textoDaMensalidade(
        negociacao("a", {
          ultima_cotacao: { ...base, status: "ok", plano: { nome: "Essencial", mensalidade_final_centavos: 13175 } },
        }),
      ),
    ).toBe(`${formatarReais(13175)}/mês`);
  });

  it("cotação vencida só depois do dia da validade", () => {
    const comValidade = negociacao("a", {
      ultima_cotacao: { id: "c", numero: 1, criada_em: "", status: "ok", valida_ate: "2026-12-17", plano: null },
    });
    expect(cotacaoVencida(comValidade, "2026-12-17")).toBe(false);
    expect(cotacaoVencida(comValidade, "2026-12-18")).toBe(true);
    expect(cotacaoVencida(negociacao("b"), "2026-12-18")).toBe(false);
  });

  it("Venda sem cotação com planos pede confirmação", () => {
    const semPlanos = { tem_cotacao_com_planos: false, ultima_com_planos_tem_plano: false };
    expect(perguntaAntesDeMover("venda", semPlanos)).toBe(PERGUNTA_VENDA_SEM_PLANOS);
    expect(perguntaAntesDeMover("perdida", semPlanos)).toBeNull();
  });

  it("Venda com a última cotação sem plano escolhido pede confirmação", () => {
    const semEscolha = { tem_cotacao_com_planos: true, ultima_com_planos_tem_plano: false };
    expect(perguntaAntesDeMover("venda", semEscolha)).toBe(PERGUNTA_VENDA_SEM_PLANO_ESCOLHIDO);
    expect(perguntaAntesDeMover("em_negociacao", semEscolha)).toBeNull();
  });

  it("planosParaVenda olha a última cotação com planos", () => {
    expect(planosParaVenda([])).toEqual({ tem_cotacao_com_planos: false, ultima_com_planos_tem_plano: false });
    expect(
      planosParaVenda([
        { numero: 3, status: "fora_da_tabela", plano_escolhido: null },
        { numero: 2, status: "ok", plano_escolhido: "ouro" },
        { numero: 1, status: "ok", plano_escolhido: null },
      ]),
    ).toEqual({ tem_cotacao_com_planos: true, ultima_com_planos_tem_plano: true });
    expect(
      planosParaVenda([
        { numero: 1, status: "ok", plano_escolhido: "ouro" },
        { numero: 2, status: "ok", plano_escolhido: null },
      ]),
    ).toEqual({ tem_cotacao_com_planos: true, ultima_com_planos_tem_plano: false });
  });

  it("Venda com plano escolhido não pergunta", () => {
    expect(perguntaAntesDeMover("venda", { tem_cotacao_com_planos: true, ultima_com_planos_tem_plano: true })).toBeNull();
  });
});

describe("uma etapa por vez", () => {
  it("botão principal avança uma etapa; em Venda e Perdida não há", () => {
    expect(proximoPasso("novo_lead")).toEqual({ destino: "cotacao", rotulo: "Avançar para Cotação" });
    expect(proximoPasso("cotacao")).toEqual({ destino: "em_negociacao", rotulo: "Avançar para Em negociação" });
    expect(proximoPasso("em_negociacao")).toEqual({ destino: "venda", rotulo: "Marcar como venda" });
    expect(proximoPasso("venda")).toBeNull();
    expect(proximoPasso("perdida")).toBeNull();
  });

  it("sem etapa na URL, abre a primeira que tem negociação", () => {
    expect(etapaPadrao(agruparPorEtapa([negociacao("a", { etapa: "em_negociacao" })]))).toBe("em_negociacao");
    expect(etapaPadrao(agruparPorEtapa([]))).toBe("novo_lead");
  });

  it("etapa aberta sem resultado: aponta a primeira que tem", () => {
    const colunas = agruparPorEtapa([negociacao("a", { etapa: "venda" }), negociacao("b", { etapa: "perdida" })]);
    expect(outraEtapaComResultado(colunas, "cotacao")).toBe("venda");
    expect(outraEtapaComResultado(colunas, "venda")).toBeNull();
    expect(outraEtapaComResultado(agruparPorEtapa([]), "cotacao")).toBeNull();
  });

  it("etapa da URL só vale se existir", () => {
    expect(ehEtapa("venda")).toBe(true);
    expect(ehEtapa("ganha")).toBe(false);
    expect(ehEtapa(null)).toBe(false);
  });
});
