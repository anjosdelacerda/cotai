import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";

export interface LinhaDaFaixa {
  id: number;
  adesao_centavos: number | null;
  participacao_tipo: "fixa" | "percentual";
  participacao_centavos: number | null;
  participacao_bps: number | null;
  cobra_rastreador: boolean;
}

export interface LinhaDeMensalidade {
  faixa_id: number;
  plano_id: string;
  mensalidade_centavos: number;
}

export interface LinhaDeServico {
  plano_id: string;
  regional_id: string;
  servico_id: string;
  detalhe: string | null;
  ordem: number;
}

export interface LinhaDeAdicional {
  plano_id: string;
  regional_id: string;
  adicional_id: string;
  preco_centavos: number;
  ordem: number;
}

export interface LinhaDaTabela {
  id: string;
  nome: string;
  vigente_de: string;
  vigente_ate: string | null;
  adesao_padrao_centavos: number;
}

export interface ComposicaoGuardada {
  plano_id: string;
  regional_id: string;
  servicos: LinhaDeServico[];
  adicionais: LinhaDeAdicional[];
}

export interface RetratoDosPrecos {
  faixa: LinhaDaFaixa;
  mensalidades: LinhaDeMensalidade[];
  tabela: LinhaDaTabela;
  composicoes: ComposicaoGuardada[];
}

export interface AlvosDoRetrato {
  faixaId: number;
  tabelaId: string;
  composicoes: { plano_id: string; regional_id: string }[];
}

function exigirSemErro(onde: string, erro: { message: string } | null): void {
  if (erro) throw new Error(`${onde}: ${erro.message}`);
}

async function lerFaixa(secreto: ClienteSupabase, id: number): Promise<LinhaDaFaixa> {
  const { data, error } = await secreto
    .from("faixas")
    .select("id, adesao_centavos, participacao_tipo, participacao_centavos, participacao_bps, cobra_rastreador")
    .eq("id", id)
    .single();
  exigirSemErro("ler a faixa", error);
  if (!data) throw new Error("faixa não encontrada");
  return data;
}

async function lerMensalidades(secreto: ClienteSupabase, faixaId: number): Promise<LinhaDeMensalidade[]> {
  const { data, error } = await secreto
    .from("faixa_mensalidades")
    .select("faixa_id, plano_id, mensalidade_centavos")
    .eq("faixa_id", faixaId)
    .order("plano_id");
  exigirSemErro("ler as mensalidades", error);
  return data ?? [];
}

async function lerTabela(secreto: ClienteSupabase, id: string): Promise<LinhaDaTabela> {
  const { data, error } = await secreto
    .from("tabelas_de_preco")
    .select("id, nome, vigente_de, vigente_ate, adesao_padrao_centavos")
    .eq("id", id)
    .single();
  exigirSemErro("ler a tabela", error);
  if (!data) throw new Error("tabela não encontrada");
  return data;
}

export async function lerComposicao(secreto: ClienteSupabase, planoId: string, regionalId: string): Promise<ComposicaoGuardada> {
  const [servicos, adicionais] = await Promise.all([
    secreto
      .from("plano_servicos")
      .select("plano_id, regional_id, servico_id, detalhe, ordem")
      .eq("plano_id", planoId)
      .eq("regional_id", regionalId)
      .order("ordem")
      .order("servico_id"),
    secreto
      .from("plano_adicionais")
      .select("plano_id, regional_id, adicional_id, preco_centavos, ordem")
      .eq("plano_id", planoId)
      .eq("regional_id", regionalId)
      .order("ordem")
      .order("adicional_id"),
  ]);
  exigirSemErro("ler plano_servicos", servicos.error);
  exigirSemErro("ler plano_adicionais", adicionais.error);
  return { plano_id: planoId, regional_id: regionalId, servicos: servicos.data ?? [], adicionais: adicionais.data ?? [] };
}

export async function lerRetrato(secreto: ClienteSupabase, alvos: AlvosDoRetrato): Promise<RetratoDosPrecos> {
  return {
    faixa: await lerFaixa(secreto, alvos.faixaId),
    mensalidades: await lerMensalidades(secreto, alvos.faixaId),
    tabela: await lerTabela(secreto, alvos.tabelaId),
    composicoes: await Promise.all(alvos.composicoes.map((c) => lerComposicao(secreto, c.plano_id, c.regional_id))),
  };
}

export function guardarNoDisco(conteudo: unknown): string {
  const arquivo = join(tmpdir(), `pancore-configuracao-originais-${Date.now()}.json`);
  writeFileSync(arquivo, JSON.stringify(conteudo, null, 2), { encoding: "utf8", mode: 0o600 });
  return arquivo;
}

async function devolverFaixa(secreto: ClienteSupabase, retrato: RetratoDosPrecos): Promise<void> {
  const { id, ...colunas } = retrato.faixa;
  const { error } = await secreto.from("faixas").update(colunas).eq("id", id);
  exigirSemErro("devolver a faixa", error);
  if (retrato.mensalidades.length > 0) {
    const { error: erroGravar } = await secreto.from("faixa_mensalidades").upsert(retrato.mensalidades, { onConflict: "faixa_id,plano_id" });
    exigirSemErro("devolver as mensalidades", erroGravar);
  }
  const ficam = retrato.mensalidades.map((m) => m.plano_id);
  let remover = secreto.from("faixa_mensalidades").delete().eq("faixa_id", id);
  if (ficam.length > 0) remover = remover.not("plano_id", "in", `(${ficam.join(",")})`);
  const { error: erroRemover } = await remover;
  exigirSemErro("tirar mensalidades a mais", erroRemover);
}

async function devolverComposicao(secreto: ClienteSupabase, composicao: ComposicaoGuardada): Promise<void> {
  const { plano_id, regional_id, servicos, adicionais } = composicao;
  if (servicos.length > 0) {
    const { error } = await secreto.from("plano_servicos").upsert(servicos, { onConflict: "plano_id,regional_id,servico_id" });
    exigirSemErro("devolver plano_servicos", error);
  }
  if (adicionais.length > 0) {
    const { error } = await secreto.from("plano_adicionais").upsert(adicionais, { onConflict: "plano_id,regional_id,adicional_id" });
    exigirSemErro("devolver plano_adicionais", error);
  }
  let servicosAMais = secreto.from("plano_servicos").delete().eq("plano_id", plano_id).eq("regional_id", regional_id);
  if (servicos.length > 0) servicosAMais = servicosAMais.not("servico_id", "in", `(${servicos.map((s) => s.servico_id).join(",")})`);
  exigirSemErro("tirar serviços a mais", (await servicosAMais).error);
  let adicionaisAMais = secreto.from("plano_adicionais").delete().eq("plano_id", plano_id).eq("regional_id", regional_id);
  if (adicionais.length > 0) adicionaisAMais = adicionaisAMais.not("adicional_id", "in", `(${adicionais.map((a) => a.adicional_id).join(",")})`);
  exigirSemErro("tirar adicionais a mais", (await adicionaisAMais).error);
}

export async function devolverRetrato(secreto: ClienteSupabase, retrato: RetratoDosPrecos): Promise<void> {
  await devolverFaixa(secreto, retrato);
  const { id, ...colunas } = retrato.tabela;
  const { error } = await secreto.from("tabelas_de_preco").update(colunas).eq("id", id);
  exigirSemErro("devolver a tabela", error);
  for (const composicao of retrato.composicoes) await devolverComposicao(secreto, composicao);
}

export function diferencasDoRetrato(original: RetratoDosPrecos, agora: RetratoDosPrecos): string[] {
  const partes: [string, unknown, unknown][] = [
    [`faixa ${original.faixa.id}`, original.faixa, agora.faixa],
    [`mensalidades da faixa ${original.faixa.id}`, original.mensalidades, agora.mensalidades],
    [`tabela ${original.tabela.id}`, original.tabela, agora.tabela],
    ...original.composicoes.map((c, i): [string, unknown, unknown] => [
      `composição de ${c.plano_id} em ${c.regional_id}`,
      c,
      agora.composicoes[i],
    ]),
  ];
  return partes.filter(([, antes, depois]) => JSON.stringify(antes) !== JSON.stringify(depois)).map(([nome]) => nome);
}
