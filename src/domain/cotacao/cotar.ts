/*
 * Cálculo da cotação (playbook R1 a R26). Função pura: não lê banco, relógio nem rede.
 * Todos os preços, tetos e listas vêm do catálogo recebido.
 */

import { dataValida, somarDias } from "./datas";
import { aplicarBps, aplicarDesconto } from "./dinheiro";
import {
  mensagemEntradaInvalida,
  mensagemErro,
  mensagemForaDaTabela,
} from "./mensagens";
import { normalizar } from "./normalizar";
import type {
  Adicional,
  Base,
  CampoEntrada,
  Catalogo,
  Categoria,
  CodigoErro,
  EntradaCotacao,
  Faixa,
  ListaDeVeiculos,
  MarcaNaLista,
  MotivoForaDaTabela,
  ParticipacaoCalculada,
  Plano,
  PlanoCotado,
  Regional,
  ResultadoCotacao,
  ResultadoErro,
  Tabela,
  TipoVeiculo,
} from "./tipos";

/** R22: percentuais de cupom aceitos. */
export const CUPONS_VALIDOS: readonly number[] = [5, 10, 15];

/** R25: dias de validade da proposta. */
export const DIAS_DE_VALIDADE = 7;

/** R5: tipos que vão direto para a categoria, sem consultar a lista de veículos. */
const TIPOS_SEM_LISTA: readonly TipoVeiculo[] = ["caminhao"];

type Passo<T, F> = { ok: true; valor: T } | { ok: false; falha: F };

const sucesso = <T>(valor: T): { ok: true; valor: T } => ({ ok: true, valor });
const falhou = <F>(motivo: F): { ok: false; falha: F } => ({ ok: false, falha: motivo });

function erro(codigo: Exclude<CodigoErro, "entrada_invalida">): ResultadoErro {
  return { status: "erro", codigo, mensagem: mensagemErro(codigo) };
}

function entradaInvalida(campo: CampoEntrada): ResultadoErro {
  return { status: "erro", codigo: "entrada_invalida", mensagem: mensagemEntradaInvalida(campo) };
}

const ehInteiroNaoNegativo = (valor: unknown): valor is number =>
  typeof valor === "number" && Number.isSafeInteger(valor) && valor >= 0;

// ---------- Entrada ----------

/** Confere os campos da entrada. Adesões são conferidas em montarPlanos, só nos planos que aparecem. */
export function validarEntrada(
  entrada: EntradaCotacao,
  categorias: Categoria[],
): CampoEntrada | null {
  if (!dataValida(entrada.data)) return "data";
  if (!categorias.some((c) => c.tipo_veiculo === entrada.tipo)) return "tipo";
  if (entrada.ano_modelo != null && !(ehInteiroNaoNegativo(entrada.ano_modelo) && entrada.ano_modelo > 0)) {
    return "ano_modelo";
  }
  if (!ehInteiroNaoNegativo(entrada.valor_fipe_centavos)) return "valor_fipe_centavos";
  if (entrada.cupom_pct != null && !CUPONS_VALIDOS.includes(entrada.cupom_pct)) return "cupom_pct";
  return null;
}

// ---------- R1, R2, R3: regional ----------

export type ErroRegional = Extract<
  CodigoErro,
  "base_inexistente" | "uf_obrigatoria" | "uf_sem_regional" | "regional_fora_da_base"
>;

export interface RegionalResolvida {
  base: Base;
  regional: Regional;
}

export function resolverRegional(
  catalogo: Pick<Catalogo, "bases" | "regionais">,
  baseId: string,
  uf: string | null | undefined,
): Passo<RegionalResolvida, ErroRegional> {
  const base = catalogo.bases.find((b) => b.id === baseId);
  if (!base) return falhou("base_inexistente");

  const ufNormalizada = (uf ?? "").trim().toUpperCase();

  if (ufNormalizada === "") {
    // R2: sem estado, só se a base trabalha com uma regional só.
    if (base.regionais.length !== 1) return falhou("uf_obrigatoria");
    const regional = catalogo.regionais.find((r) => r.id === base.regionais[0]);
    return regional ? sucesso({ base, regional }) : falhou("regional_fora_da_base");
  }

  const regional = catalogo.regionais.find((r) =>
    r.ufs.some((u) => u.toUpperCase() === ufNormalizada),
  );
  if (!regional) return falhou("uf_sem_regional");
  if (!base.regionais.includes(regional.id)) return falhou("regional_fora_da_base");
  return sucesso({ base, regional });
}

// ---------- R4: tabela vigente ----------

export function escolherTabelaVigente(
  tabelas: Tabela[],
  regionalId: string,
  data: string,
): Tabela | null {
  const vigentes = tabelas.filter(
    (t) =>
      t.regional === regionalId &&
      t.vigente_de <= data &&
      (t.vigente_ate === null || data <= t.vigente_ate),
  );
  return vigentes.reduce<Tabela | null>(
    (escolhida, t) => (escolhida === null || t.vigente_de > escolhida.vigente_de ? t : escolhida),
    null,
  );
}

// ---------- R5 a R8: categoria ----------

export interface CategoriaEncontrada {
  categoria: Categoria;
  /** A marca na lista da categoria; null quando o tipo não usa lista. */
  marca: MarcaNaLista | null;
}

interface Candidato extends CategoriaEncontrada {
  porVersao: boolean;
  tamanhoFamilia: number;
}

function compararCandidatos(a: Candidato, b: Candidato): number {
  if (a.porVersao !== b.porVersao) return a.porVersao ? -1 : 1;
  if (a.tamanhoFamilia !== b.tamanhoFamilia) return b.tamanhoFamilia - a.tamanhoFamilia;
  return a.categoria.desempate - b.categoria.desempate;
}

export function acharCategoria(
  categorias: Categoria[],
  lista: ListaDeVeiculos | undefined,
  tipo: TipoVeiculo,
  marca: string,
  modelo: string,
): CategoriaEncontrada | null {
  const doTipo = categorias.filter((c) => c.tipo_veiculo === tipo);

  if (TIPOS_SEM_LISTA.includes(tipo)) {
    const [direta] = [...doTipo].sort((a, b) => a.desempate - b.desempate);
    return direta ? { categoria: direta, marca: null } : null;
  }

  const marcaNormalizada = normalizar(marca);
  const modeloNormalizado = normalizar(modelo);
  const candidatos: Candidato[] = [];

  for (const categoria of doTipo) {
    const naLista = (lista?.[categoria.id] ?? []).find(
      (m) => normalizar(m.marca) === marcaNormalizada,
    );
    if (!naLista) continue;

    if (naLista.versoes.some((v) => normalizar(v) === modeloNormalizado)) {
      candidatos.push({ categoria, marca: naLista, porVersao: true, tamanhoFamilia: 0 });
      continue;
    }

    const tamanhoFamilia = naLista.familias
      .map(normalizar)
      .filter((f) => f !== "" && modeloNormalizado.startsWith(f))
      .reduce((maior, f) => Math.max(maior, f.length), 0);
    if (tamanhoFamilia > 0) {
      candidatos.push({ categoria, marca: naLista, porVersao: false, tamanhoFamilia });
    }
  }

  const [vencedor] = candidatos.sort(compararCandidatos);
  return vencedor ? { categoria: vencedor.categoria, marca: vencedor.marca } : null;
}

// ---------- R9: ano mínimo ----------

/** Devolve o ano a partir do qual cobre, se o veículo for mais velho; senão null. */
export function anoNaoCoberto(
  marca: MarcaNaLista | null,
  anoModelo: number | null | undefined,
): number | null {
  if (anoModelo == null || marca?.ano_minimo == null) return null;
  return anoModelo < marca.ano_minimo ? marca.ano_minimo : null;
}

// ---------- R10, R11: faixa e teto ----------

export type FaixaEncontrada =
  | { ok: true; faixa: Faixa }
  | { ok: false; motivo: Extract<MotivoForaDaTabela, "sem_faixa" | "acima_do_teto">; teto_centavos: number | null };

export function acharFaixa(
  tabela: Tabela,
  categoriaId: string,
  valorFipeCentavos: number,
): FaixaEncontrada {
  const faixas = tabela.faixas.filter((f) => f.categoria === categoriaId);
  if (faixas.length === 0) return { ok: false, motivo: "sem_faixa", teto_centavos: null };

  const teto = Math.max(...faixas.map((f) => f.fipe_ate_centavos));
  if (valorFipeCentavos > teto) return { ok: false, motivo: "acima_do_teto", teto_centavos: teto };

  const faixa = faixas.find(
    (f) => f.fipe_de_centavos <= valorFipeCentavos && valorFipeCentavos <= f.fipe_ate_centavos,
  );
  return faixa ? { ok: true, faixa } : { ok: false, motivo: "sem_faixa", teto_centavos: null };
}

// ---------- R15, R17: participação ----------

export function calcularParticipacao(faixa: Faixa, valorFipeCentavos: number): ParticipacaoCalculada {
  const p = faixa.participacao;
  return p.tipo === "fixa"
    ? { tipo: "fixa", bps: null, valor_centavos: p.centavos }
    : { tipo: "percentual", bps: p.bps, valor_centavos: aplicarBps(valorFipeCentavos, p.bps) };
}

// ---------- R12 a R24: planos ----------

export interface DadosPlanos {
  planos: Plano[];
  servicos: Catalogo["servicos"];
  adicionais: Adicional[];
  regionalId: string;
  tabela: Tabela;
  faixa: Faixa;
}

export interface EscolhasPlanos {
  plano?: string | null;
  adicionais?: Record<string, string[]> | null;
  adesoes?: Record<string, number> | null;
  cupom_pct?: number | null;
}

/** R12: planos com mensalidade na faixa e que atendem a regional, na ordem. */
export function planosDisponiveis(planos: Plano[], faixa: Faixa, regionalId: string): Plano[] {
  return planos
    .filter((p) => faixa.mensalidades[p.id] !== undefined && p.regionais.includes(regionalId))
    .sort((a, b) => a.ordem - b.ordem);
}

function adicionaisConflitam(a: Adicional | undefined, b: Adicional | undefined): boolean {
  if (!a || !b) return false;
  return a.conflita_com.includes(b.id) || b.conflita_com.includes(a.id);
}

export function montarPlanos(
  dados: DadosPlanos,
  escolhas: EscolhasPlanos,
): Passo<PlanoCotado[], ResultadoErro> {
  const disponiveis = planosDisponiveis(dados.planos, dados.faixa, dados.regionalId);
  if (disponiveis.length === 0) return falhou(erro("sem_plano_na_faixa"));

  const planoEscolhido = escolhas.plano ? escolhas.plano : null;
  if (planoEscolhido !== null && !disponiveis.some((p) => p.id === planoEscolhido)) {
    return falhou(erro("plano_indisponivel"));
  }

  const adicionalPorId = new Map(dados.adicionais.map((a) => [a.id, a]));
  const servicoPorId = new Map(dados.servicos.map((s) => [s.id, s]));
  const adesaoDeTabela = dados.faixa.adesao_centavos ?? dados.tabela.adesao_padrao_centavos;
  const cupom = escolhas.cupom_pct ?? null;

  const cotados: PlanoCotado[] = [];

  for (const plano of disponiveis) {
    const composicao = plano.composicao[dados.regionalId] ?? { servicos: [], adicionais: [] };
    const pedidos = new Set(escolhas.adicionais?.[plano.id] ?? []);

    // R19: só os da composição, com o preço dela; na ordem da composição.
    const oferecidos = composicao.adicionais.map((item) => ({
      adicional: item.adicional,
      nome: adicionalPorId.get(item.adicional)?.nome ?? item.adicional,
      preco_centavos: item.preco_centavos,
      marcado: pedidos.has(item.adicional),
    }));
    const marcados = oferecidos.filter((a) => a.marcado);

    // R21: conflito nos dois sentidos.
    for (const [i, a] of marcados.entries()) {
      for (const b of marcados.slice(i + 1)) {
        if (adicionaisConflitam(adicionalPorId.get(a.adicional), adicionalPorId.get(b.adicional))) {
          return falhou(erro("adicionais_conflitantes"));
        }
      }
    }

    // R23: adesão combinada, de zero para cima.
    const combinada = escolhas.adesoes?.[plano.id];
    if (combinada != null && !ehInteiroNaoNegativo(combinada)) {
      return falhou(entradaInvalida("adesoes"));
    }

    const mensalidadeOriginal = dados.faixa.mensalidades[plano.id];
    const adicionaisCentavos = marcados.reduce((soma, a) => soma + a.preco_centavos, 0);
    const semDesconto = mensalidadeOriginal + adicionaisCentavos;
    // R20, R22, R24
    const mensalidadeFinal = cupom === null ? semDesconto : aplicarDesconto(semDesconto, cupom);

    // R18
    const servicos = composicao.servicos.map((item) => {
      const nome = servicoPorId.get(item.servico)?.nome ?? item.servico;
      return item.detalhe ? `${nome} — ${item.detalhe}` : nome;
    });

    cotados.push({
      plano: plano.id,
      nome: plano.nome,
      descricao: plano.descricao,
      selecionado: plano.id === planoEscolhido,
      servicos,
      qtd_servicos: servicos.length,
      adicionais_oferecidos: oferecidos,
      adicionais_marcados: marcados.map((a) => a.adicional),
      mensalidade_original_centavos: mensalidadeOriginal,
      adicionais_centavos: adicionaisCentavos,
      cupom_pct: cupom,
      desconto_centavos: semDesconto - mensalidadeFinal,
      mensalidade_final_centavos: mensalidadeFinal,
      adesao_original_centavos: adesaoDeTabela,
      adesao_final_centavos: combinada ?? adesaoDeTabela,
    });
  }

  return sucesso(cotados);
}

// ---------- Cotação completa ----------

export function cotar(entrada: EntradaCotacao, catalogo: Catalogo): ResultadoCotacao {
  const campoInvalido = validarEntrada(entrada, catalogo.categorias);
  if (campoInvalido) return entradaInvalida(campoInvalido);

  const regionalResolvida = resolverRegional(catalogo, entrada.base, entrada.uf);
  if (!regionalResolvida.ok) return erro(regionalResolvida.falha);
  const { regional } = regionalResolvida.valor;

  const tabela = escolherTabelaVigente(catalogo.tabelas, regional.id, entrada.data);
  if (!tabela) return erro("sem_tabela_vigente");

  const foraDaTabela = (
    categoria: string | null,
    motivo: MotivoForaDaTabela,
    teto_centavos: number | null,
    cobre_desde: number | null,
  ): ResultadoCotacao => ({
    status: "fora_da_tabela",
    regional: regional.id,
    tabela: tabela.id,
    categoria,
    motivo,
    teto_centavos,
    cobre_desde,
    mensagem: mensagemForaDaTabela(motivo, { teto_centavos, cobre_desde }),
  });

  const encontrada = acharCategoria(
    catalogo.categorias,
    catalogo.listas_de_veiculos[tabela.lista_de_veiculos],
    entrada.tipo,
    entrada.marca,
    entrada.modelo,
  );
  if (!encontrada) return foraDaTabela(null, "nao_coberto", null, null);
  const { categoria } = encontrada;

  const cobreDesde = anoNaoCoberto(encontrada.marca, entrada.ano_modelo);
  if (cobreDesde !== null) return foraDaTabela(categoria.id, "ano_nao_coberto", null, cobreDesde);

  const faixaEncontrada = acharFaixa(tabela, categoria.id, entrada.valor_fipe_centavos);
  if (!faixaEncontrada.ok) {
    return foraDaTabela(categoria.id, faixaEncontrada.motivo, faixaEncontrada.teto_centavos, null);
  }
  const { faixa } = faixaEncontrada;

  const planos = montarPlanos(
    {
      planos: catalogo.planos,
      servicos: catalogo.servicos,
      adicionais: catalogo.adicionais,
      regionalId: regional.id,
      tabela,
      faixa,
    },
    entrada,
  );
  if (!planos.ok) return planos.falha;

  const escolhido = planos.valor.find((p) => p.selecionado) ?? null;
  const adesaoDeTabela = faixa.adesao_centavos ?? tabela.adesao_padrao_centavos;

  return {
    status: "ok",
    data: entrada.data,
    regional: regional.id,
    regional_nome: regional.nome,
    tabela: tabela.id,
    tabela_nome: tabela.nome,
    categoria: categoria.id,
    categoria_nome: categoria.nome,
    faixa: [faixa.fipe_de_centavos, faixa.fipe_ate_centavos],
    participacao: calcularParticipacao(faixa, entrada.valor_fipe_centavos),
    cobra_rastreador: faixa.cobra_rastreador,
    cupom_pct: entrada.cupom_pct ?? null,
    plano_escolhido: escolhido?.plano ?? null,
    adesao_original_centavos: adesaoDeTabela,
    adesao_final_centavos: escolhido?.adesao_final_centavos ?? adesaoDeTabela,
    planos: planos.valor,
    valida_ate: somarDias(entrada.data, DIAS_DE_VALIDADE),
  };
}
