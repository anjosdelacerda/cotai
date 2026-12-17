import "server-only";
import type { PostgrestError } from "@supabase/supabase-js";
import {
  conflitosDoAdicional,
  gerarId,
  listarComE,
  mudancasDeConflito,
  nomeRepetido,
  ufsEmOutraRegional,
} from "@/features/configuracao/regras";
import type {
  Adicional,
  Base,
  DadosAdicional,
  DadosBase,
  DadosRegional,
  DadosServico,
  DadosUsuario,
  ItemComNome,
  Regional,
  Servico,
  UsuarioDaLista,
} from "@/features/configuracao/types";
import { ErroHttp } from "@/server/http/respostas";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { buscarTodas, ErroDeBanco } from "@/server/supabase/paginar";

const VIOLA_CHAVE_ESTRANGEIRA = "23503";
const VIOLA_UNICIDADE = "23505";
const TENTATIVAS_DE_ID = 3;

export type CadastroComExclusao = "regionais" | "bases" | "servicos" | "adicionais" | "planos";

const ROTULO_DO_ITEM: Record<CadastroComExclusao, string> = {
  regionais: "esta regional",
  bases: "esta base",
  servicos: "este serviço",
  adicionais: "este adicional",
  planos: "este plano",
};

const LUGAR_DA_TABELA: Record<string, string> = {
  perfis: "usuários",
  negociacoes: "negociações",
  base_regionais: "bases",
  plano_regionais: "planos",
  plano_servicos: "planos",
  plano_adicionais: "planos",
  tabelas_de_preco: "tabelas de preços",
  regional_ufs: "estados",
  faixa_mensalidades: "faixas de preço",
};

export function falhou(onde: string, erro: PostgrestError): never {
  throw new ErroDeBanco(onde, erro);
}

function estadosOcupados(ocupados: { uf: string; regional_id: string }[], nomes: Map<string, string>): ErroHttp {
  const partes = ocupados.map((o) => `${o.uf} é da regional ${nomes.get(o.regional_id) ?? o.regional_id}`);
  return new ErroHttp(409, "estado_em_outra_regional", `Cada estado fica em uma regional só: ${listarComE(partes)}.`);
}

async function idsExistentes(cliente: ClienteSupabase, tabela: CadastroComExclusao): Promise<string[]> {
  const linhas = await buscarTodas(tabela, (de, ate) => cliente.from(tabela).select("id").order("id").range(de, ate));
  return linhas.map((l) => l.id);
}

export async function incluirComIdNovo(
  cliente: ClienteSupabase,
  tabela: CadastroComExclusao,
  nome: string,
  incluir: (id: string) => PromiseLike<{ error: PostgrestError | null }>,
): Promise<string> {
  for (let tentativa = 1; ; tentativa++) {
    const id = gerarId(nome, await idsExistentes(cliente, tabela));
    const { error } = await incluir(id);
    if (!error) return id;
    if (error.code !== VIOLA_UNICIDADE || tentativa >= TENTATIVAS_DE_ID) falhou(tabela, error);
  }
}

export async function nomesDasRegionais(cliente: ClienteSupabase): Promise<Map<string, string>> {
  const linhas = await buscarTodas("regionais", (de, ate) =>
    cliente.from("regionais").select("id, nome").order("id").range(de, ate),
  );
  return new Map(linhas.map((r) => [r.id, r.nome]));
}

export async function existe(cliente: ClienteSupabase, tabela: CadastroComExclusao, id: string): Promise<boolean> {
  const { data, error } = await cliente.from(tabela).select("id").eq("id", id).maybeSingle();
  if (error) falhou(tabela, error);
  return data !== null;
}

export async function listarRegionais(cliente: ClienteSupabase): Promise<Regional[]> {
  const [regionais, ufs] = await Promise.all([
    buscarTodas("regionais", (de, ate) => cliente.from("regionais").select("id, nome").order("nome").order("id").range(de, ate)),
    buscarTodas("regional_ufs", (de, ate) => cliente.from("regional_ufs").select("uf, regional_id").order("uf").range(de, ate)),
  ]);
  return regionais.map((r) => ({
    id: r.id,
    nome: r.nome,
    ufs: ufs.filter((u) => u.regional_id === r.id).map((u) => u.uf),
  }));
}

async function gravarUfs(cliente: ClienteSupabase, regionalId: string, ufs: string[]): Promise<void> {
  const { data: atuais, error } = await cliente.from("regional_ufs").select("uf").eq("regional_id", regionalId);
  if (error) falhou("regional_ufs", error);
  const tinha = new Set(atuais.map((a) => a.uf));
  const novas = ufs.filter((uf) => !tinha.has(uf));
  if (novas.length > 0) {
    const { error: erroIncluir } = await cliente
      .from("regional_ufs")
      .insert(novas.map((uf) => ({ uf, regional_id: regionalId })));
    if (erroIncluir?.code === VIOLA_UNICIDADE) {
      throw new ErroHttp(409, "estado_em_outra_regional", "Um dos estados já é de outra regional. Cada estado fica em uma regional só.");
    }
    if (erroIncluir) falhou("regional_ufs", erroIncluir);
  }
  const sairam = [...tinha].filter((uf) => !ufs.includes(uf));
  if (sairam.length > 0) {
    const { error: erroRemover } = await cliente.from("regional_ufs").delete().eq("regional_id", regionalId).in("uf", sairam);
    if (erroRemover) falhou("regional_ufs", erroRemover);
  }
}

async function conferirEstadosLivres(cliente: ClienteSupabase, regionalId: string | null, ufs: string[]): Promise<void> {
  if (ufs.length === 0) return;
  const { data, error } = await cliente.from("regional_ufs").select("uf, regional_id").in("uf", ufs);
  if (error) falhou("regional_ufs", error);
  const ocupados = ufsEmOutraRegional(regionalId, ufs, data);
  if (ocupados.length > 0) throw estadosOcupados(ocupados, await nomesDasRegionais(cliente));
}

export async function criarRegional(cliente: ClienteSupabase, dados: DadosRegional): Promise<string> {
  await conferirEstadosLivres(cliente, null, dados.ufs);
  const id = await incluirComIdNovo(cliente, "regionais", dados.nome, (novo) =>
    cliente.from("regionais").insert({ id: novo, nome: dados.nome }),
  );
  await gravarUfs(cliente, id, dados.ufs);
  return id;
}

export async function alterarRegional(cliente: ClienteSupabase, id: string, dados: DadosRegional): Promise<boolean> {
  if (!(await existe(cliente, "regionais", id))) return false;
  await conferirEstadosLivres(cliente, id, dados.ufs);
  const { error } = await cliente.from("regionais").update({ nome: dados.nome }).eq("id", id);
  if (error) falhou("regionais", error);
  await gravarUfs(cliente, id, dados.ufs);
  return true;
}

export async function listarBases(cliente: ClienteSupabase): Promise<Base[]> {
  const [bases, ligacoes, nomes] = await Promise.all([
    buscarTodas("bases", (de, ate) => cliente.from("bases").select("id, nome, publico").order("nome").order("id").range(de, ate)),
    buscarTodas("base_regionais", (de, ate) =>
      cliente.from("base_regionais").select("base_id, regional_id").order("base_id").order("regional_id").range(de, ate),
    ),
    nomesDasRegionais(cliente),
  ]);
  return bases.map((b) => ({
    id: b.id,
    nome: b.nome,
    publico: b.publico === "externo" ? "externo" : "interno",
    regionais: ligacoes
      .filter((l) => l.base_id === b.id)
      .map((l) => ({ id: l.regional_id, nome: nomes.get(l.regional_id) ?? l.regional_id }))
      .sort((a, c) => a.nome.localeCompare(c.nome)),
  }));
}

async function conferirRegionaisExistem(cliente: ClienteSupabase, regionais: string[]): Promise<void> {
  const nomes = await nomesDasRegionais(cliente);
  const faltam = regionais.filter((r) => !nomes.has(r));
  if (faltam.length > 0) throw new ErroHttp(400, "entrada_invalida", "Uma das regionais escolhidas não existe mais. Recarregue a página.");
}

async function gravarRegionaisDaBase(cliente: ClienteSupabase, baseId: string, regionais: string[]): Promise<void> {
  const { data: atuais, error } = await cliente.from("base_regionais").select("regional_id").eq("base_id", baseId);
  if (error) falhou("base_regionais", error);
  const tinha = new Set(atuais.map((a) => a.regional_id));
  const novas = regionais.filter((r) => !tinha.has(r));
  if (novas.length > 0) {
    const { error: erroIncluir } = await cliente
      .from("base_regionais")
      .insert(novas.map((regional_id) => ({ base_id: baseId, regional_id })));
    if (erroIncluir) falhou("base_regionais", erroIncluir);
  }
  const sairam = [...tinha].filter((r) => !regionais.includes(r));
  if (sairam.length > 0) {
    const { error: erroRemover } = await cliente.from("base_regionais").delete().eq("base_id", baseId).in("regional_id", sairam);
    if (erroRemover) falhou("base_regionais", erroRemover);
  }
}

export async function criarBase(cliente: ClienteSupabase, dados: DadosBase): Promise<string> {
  await conferirRegionaisExistem(cliente, dados.regionais);
  const id = await incluirComIdNovo(cliente, "bases", dados.nome, (novo) =>
    cliente.from("bases").insert({ id: novo, nome: dados.nome, publico: dados.publico }),
  );
  await gravarRegionaisDaBase(cliente, id, dados.regionais);
  return id;
}

export async function alterarBase(cliente: ClienteSupabase, id: string, dados: DadosBase): Promise<boolean> {
  if (!(await existe(cliente, "bases", id))) return false;
  await conferirRegionaisExistem(cliente, dados.regionais);
  const { error } = await cliente.from("bases").update({ nome: dados.nome, publico: dados.publico }).eq("id", id);
  if (error) falhou("bases", error);
  await gravarRegionaisDaBase(cliente, id, dados.regionais);
  return true;
}

export async function listarServicos(cliente: ClienteSupabase): Promise<Servico[]> {
  const linhas = await buscarTodas("servicos", (de, ate) =>
    cliente.from("servicos").select("id, nome, tipo, descricao").order("nome").order("id").range(de, ate),
  );
  return linhas.map((s) => ({
    id: s.id,
    nome: s.nome,
    tipo: s.tipo === "beneficio" ? "beneficio" : "assistencia",
    descricao: s.descricao,
  }));
}

export async function criarServico(cliente: ClienteSupabase, dados: DadosServico): Promise<string> {
  return incluirComIdNovo(cliente, "servicos", dados.nome, (novo) =>
    cliente.from("servicos").insert({ id: novo, nome: dados.nome, tipo: dados.tipo, descricao: dados.descricao }),
  );
}

export async function alterarServico(cliente: ClienteSupabase, id: string, dados: DadosServico): Promise<boolean> {
  const { data, error } = await cliente
    .from("servicos")
    .update({ nome: dados.nome, tipo: dados.tipo, descricao: dados.descricao })
    .eq("id", id)
    .select("id");
  if (error) falhou("servicos", error);
  return data.length > 0;
}

async function ligacoesDeConflito(cliente: ClienteSupabase) {
  return buscarTodas("adicional_conflitos", (de, ate) =>
    cliente
      .from("adicional_conflitos")
      .select("adicional_id, conflita_com_id")
      .order("adicional_id")
      .order("conflita_com_id")
      .range(de, ate),
  );
}

export async function listarAdicionais(cliente: ClienteSupabase): Promise<Adicional[]> {
  const [adicionais, ligacoes, ofertas] = await Promise.all([
    buscarTodas("adicionais", (de, ate) =>
      cliente.from("adicionais").select("id, nome, preco_centavos").order("nome").order("id").range(de, ate),
    ),
    ligacoesDeConflito(cliente),
    buscarTodas("plano_adicionais", (de, ate) =>
      cliente
        .from("plano_adicionais")
        .select("adicional_id, plano_id, regional_id, preco_centavos")
        .order("adicional_id")
        .order("plano_id")
        .order("regional_id")
        .range(de, ate),
    ),
  ]);
  const nomes = new Map(adicionais.map((a) => [a.id, a.nome]));
  const comNome = (id: string): ItemComNome => ({ id, nome: nomes.get(id) ?? id });
  return adicionais.map((a) => {
    const doAdicional = ofertas.filter((o) => o.adicional_id === a.id);
    return {
      id: a.id,
      nome: a.nome,
      preco_centavos: a.preco_centavos,
      conflita_com: conflitosDoAdicional(a.id, ligacoes).map(comNome),
      oferta: {
        planos: new Set(doAdicional.map((o) => o.plano_id)).size,
        precos_centavos: [...new Set(doAdicional.map((o) => o.preco_centavos))].sort((x, y) => x - y),
      },
    };
  });
}

async function gravarConflitos(cliente: ClienteSupabase, id: string, desejados: string[]): Promise<void> {
  const existentes = new Set(await idsExistentes(cliente, "adicionais"));
  if (desejados.some((outro) => !existentes.has(outro))) {
    throw new ErroHttp(400, "entrada_invalida", "Um dos adicionais escolhidos não existe mais. Recarregue a página.");
  }
  const { incluir, remover } = mudancasDeConflito(id, await ligacoesDeConflito(cliente), desejados);
  if (incluir.length > 0) {
    const { error } = await cliente.from("adicional_conflitos").insert(incluir);
    if (error) falhou("adicional_conflitos", error);
  }
  for (const ligacao of remover) {
    const { error } = await cliente
      .from("adicional_conflitos")
      .delete()
      .eq("adicional_id", ligacao.adicional_id)
      .eq("conflita_com_id", ligacao.conflita_com_id);
    if (error) falhou("adicional_conflitos", error);
  }
}

async function nomesDosAdicionais(cliente: ClienteSupabase): Promise<ItemComNome[]> {
  return buscarTodas("adicionais", (de, ate) => cliente.from("adicionais").select("id, nome").order("id").range(de, ate));
}

function recusarNomeRepetido(nome: string, existentes: ItemComNome[], ignorarId: string | null): void {
  if (nomeRepetido(nome, existentes, ignorarId)) {
    throw new ErroHttp(409, "nome_repetido", "Já existe um adicional com esse nome.");
  }
}

export async function criarAdicional(cliente: ClienteSupabase, dados: DadosAdicional): Promise<string> {
  recusarNomeRepetido(dados.nome, await nomesDosAdicionais(cliente), null);
  const id = await incluirComIdNovo(cliente, "adicionais", dados.nome, (novo) =>
    cliente.from("adicionais").insert({ id: novo, nome: dados.nome, preco_centavos: dados.preco_centavos }),
  );
  await gravarConflitos(cliente, id, dados.conflita_com);
  return id;
}

export async function alterarAdicional(cliente: ClienteSupabase, id: string, dados: DadosAdicional): Promise<boolean> {
  const existentes = await nomesDosAdicionais(cliente);
  const atual = existentes.find((a) => a.id === id);
  if (atual && atual.nome !== dados.nome) recusarNomeRepetido(dados.nome, existentes, id);
  const { data, error } = await cliente
    .from("adicionais")
    .update({ nome: dados.nome, preco_centavos: dados.preco_centavos })
    .eq("id", id)
    .select("id");
  if (error) falhou("adicionais", error);
  if (data.length === 0) return false;
  if (dados.aplicar_nos_planos) {
    const { error: erroPlanos } = await cliente
      .from("plano_adicionais")
      .update({ preco_centavos: dados.preco_centavos })
      .eq("adicional_id", id);
    if (erroPlanos) falhou("plano_adicionais", erroPlanos);
  }
  await gravarConflitos(cliente, id, dados.conflita_com);
  return true;
}

export async function listarUsuarios(cliente: ClienteSupabase): Promise<UsuarioDaLista[]> {
  const perfis = await buscarTodas("perfis", (de, ate) =>
    cliente
      .from("perfis")
      .select("id, nome, whatsapp, papel, ativo, base_id, bases ( nome )")
      .order("nome")
      .order("id")
      .range(de, ate),
  );
  return perfis.map((p) => ({
    id: p.id,
    nome: p.nome,
    whatsapp: p.whatsapp,
    papel: p.papel,
    base: { id: p.base_id, nome: p.bases?.nome ?? null },
    ativo: p.ativo,
  }));
}

export async function alterarUsuario(cliente: ClienteSupabase, id: string, dados: DadosUsuario): Promise<boolean> {
  if (!(await existe(cliente, "bases", dados.base_id))) {
    throw new ErroHttp(400, "entrada_invalida", "A base escolhida não existe mais. Recarregue a página.");
  }
  const { data, error } = await cliente
    .from("perfis")
    .update({ nome: dados.nome, whatsapp: dados.whatsapp, base_id: dados.base_id, papel: dados.papel, ativo: dados.ativo })
    .eq("id", id)
    .select("id");
  if (error) falhou("perfis", error);
  return data.length > 0;
}

async function contar(consulta: PromiseLike<{ count: number | null; error: PostgrestError | null }>, onde: string): Promise<number> {
  const { count, error } = await consulta;
  if (error) falhou(onde, error);
  return count ?? 0;
}

async function planosDistintos(
  consulta: PromiseLike<{ data: { plano_id: string }[] | null; error: PostgrestError | null }>,
  onde: string,
): Promise<number> {
  const { data, error } = await consulta;
  if (error) falhou(onde, error);
  return new Set((data ?? []).map((l) => l.plano_id)).size;
}

function plural(quantidade: number, singular: string, varios: string): string {
  return `${quantidade} ${quantidade === 1 ? singular : varios}`;
}

async function usosDoItem(cliente: ClienteSupabase, cadastro: CadastroComExclusao, id: string): Promise<string[]> {
  const contagem = (tabela: "perfis" | "negociacoes" | "base_regionais" | "tabelas_de_preco", coluna: string) =>
    contar(cliente.from(tabela).select("*", { count: "exact", head: true }).eq(coluna, id), tabela);
  const planos = (tabela: "plano_regionais" | "plano_servicos" | "plano_adicionais", coluna: string) =>
    planosDistintos(cliente.from(tabela).select("plano_id").eq(coluna, id), tabela);

  if (cadastro === "bases") {
    const [usuarios, negociacoes] = await Promise.all([contagem("perfis", "base_id"), contagem("negociacoes", "base_id")]);
    return [
      usuarios > 0 ? plural(usuarios, "usuário", "usuários") : "",
      negociacoes > 0 ? plural(negociacoes, "negociação", "negociações") : "",
    ].filter(Boolean);
  }
  if (cadastro === "regionais") {
    const [bases, emPlanos, comServicos, comAdicionais, tabelas] = await Promise.all([
      contagem("base_regionais", "regional_id"),
      planos("plano_regionais", "regional_id"),
      planos("plano_servicos", "regional_id"),
      planos("plano_adicionais", "regional_id"),
      contagem("tabelas_de_preco", "regional_id"),
    ]);
    const totalDePlanos = Math.max(emPlanos, comServicos, comAdicionais);
    return [
      bases > 0 ? plural(bases, "base", "bases") : "",
      totalDePlanos > 0 ? plural(totalDePlanos, "plano", "planos") : "",
      tabelas > 0 ? plural(tabelas, "tabela de preços", "tabelas de preços") : "",
    ].filter(Boolean);
  }
  if (cadastro === "planos") {
    const { data, error } = await cliente.from("faixa_mensalidades").select("faixa_id").eq("plano_id", id);
    if (error) falhou("faixa_mensalidades", error);
    return data.length > 0 ? [plural(data.length, "faixa de preço", "faixas de preço")] : [];
  }
  const emPlanos = await planos(cadastro === "servicos" ? "plano_servicos" : "plano_adicionais", cadastro === "servicos" ? "servico_id" : "adicional_id");
  return emPlanos > 0 ? [plural(emPlanos, "plano", "planos")] : [];
}

function lugarDoDetalhe(erro: PostgrestError): string | null {
  const tabela = /table "([a-z_]+)"/.exec(erro.details ?? "")?.[1] ?? /table "([a-z_]+)"/.exec(erro.message)?.[1];
  return tabela ? (LUGAR_DA_TABELA[tabela] ?? null) : null;
}

export async function excluirItem(cliente: ClienteSupabase, cadastro: CadastroComExclusao, id: string): Promise<boolean> {
  const { data, error } = await cliente.from(cadastro).delete().eq("id", id).select("id");
  if (error?.code === VIOLA_CHAVE_ESTRANGEIRA) {
    const usos = await usosDoItem(cliente, cadastro, id);
    const lugar = lugarDoDetalhe(error);
    const onde = usos.length > 0 ? listarComE(usos) : (lugar ?? "outros cadastros");
    throw new ErroHttp(409, "em_uso", `Não dá para excluir: ${ROTULO_DO_ITEM[cadastro]} está em uso em ${onde}.`);
  }
  if (error) falhou(cadastro, error);
  return data.length > 0;
}
