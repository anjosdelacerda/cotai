import "server-only";
import { comOrdem } from "@/features/configuracao/precos";
import type {
  Composicao,
  DadosDoPlano,
  DadosNovoPlano,
  PlanoDaLista,
  PlanoDetalhado,
} from "@/features/configuracao/types";
import { ErroHttp } from "@/server/http/respostas";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { buscarTodas } from "@/server/supabase/paginar";
import { existe, falhou, incluirComIdNovo, nomesDasRegionais } from "./configuracao.repositorio";

async function regionaisDosPlanos(cliente: ClienteSupabase, planoId?: string) {
  const ligacoes = await buscarTodas("plano_regionais", (de, ate) => {
    const consulta = cliente.from("plano_regionais").select("plano_id, regional_id").order("plano_id").order("regional_id");
    return (planoId ? consulta.eq("plano_id", planoId) : consulta).range(de, ate);
  });
  const nomes = await nomesDasRegionais(cliente);
  return (id: string) =>
    ligacoes
      .filter((l) => l.plano_id === id)
      .map((l) => ({ id: l.regional_id, nome: nomes.get(l.regional_id) ?? l.regional_id }))
      .sort((a, b) => a.nome.localeCompare(b.nome));
}

export async function listarPlanos(cliente: ClienteSupabase): Promise<PlanoDaLista[]> {
  const [planos, regionaisDe] = await Promise.all([
    buscarTodas("planos", (de, ate) =>
      cliente.from("planos").select("id, nome, descricao, tipo_veiculo, ordem").order("ordem").order("id").range(de, ate),
    ),
    regionaisDosPlanos(cliente),
  ]);
  return planos.map((p) => ({ ...p, regionais: regionaisDe(p.id) }));
}

export async function lerPlano(cliente: ClienteSupabase, id: string): Promise<PlanoDetalhado | null> {
  const { data: plano, error } = await cliente
    .from("planos")
    .select("id, nome, descricao, tipo_veiculo, ordem")
    .eq("id", id)
    .maybeSingle();
  if (error) falhou("planos", error);
  if (!plano) return null;

  const [regionaisDe, servicos, adicionais] = await Promise.all([
    regionaisDosPlanos(cliente, id),
    buscarTodas("plano_servicos", (de, ate) =>
      cliente
        .from("plano_servicos")
        .select("regional_id, servico_id, detalhe, ordem")
        .eq("plano_id", id)
        .order("regional_id")
        .order("ordem")
        .order("servico_id")
        .range(de, ate),
    ),
    buscarTodas("plano_adicionais", (de, ate) =>
      cliente
        .from("plano_adicionais")
        .select("regional_id, adicional_id, preco_centavos, ordem")
        .eq("plano_id", id)
        .order("regional_id")
        .order("ordem")
        .order("adicional_id")
        .range(de, ate),
    ),
  ]);

  const composicoes: Record<string, Composicao> = {};
  const daRegional = (regional: string) => (composicoes[regional] ??= { servicos: [], adicionais: [] });
  for (const s of servicos) daRegional(s.regional_id).servicos.push({ servico_id: s.servico_id, detalhe: s.detalhe });
  for (const a of adicionais) daRegional(a.regional_id).adicionais.push({ adicional_id: a.adicional_id, preco_centavos: a.preco_centavos });

  return { ...plano, regionais: regionaisDe(id), composicoes };
}

export async function criarPlano(cliente: ClienteSupabase, dados: DadosNovoPlano): Promise<string> {
  return incluirComIdNovo(cliente, "planos", dados.nome, (novo) =>
    cliente.from("planos").insert({
      id: novo,
      nome: dados.nome,
      descricao: dados.descricao,
      tipo_veiculo: dados.tipo_veiculo,
      ordem: dados.ordem,
    }),
  );
}

async function conferirRegionais(cliente: ClienteSupabase, regionais: string[]): Promise<void> {
  const nomes = await nomesDasRegionais(cliente);
  if (regionais.some((r) => !nomes.has(r))) {
    throw new ErroHttp(400, "entrada_invalida", "Uma das regionais escolhidas não existe mais. Recarregue a página.");
  }
}

export async function alterarPlano(cliente: ClienteSupabase, id: string, dados: DadosDoPlano): Promise<boolean> {
  if (!(await existe(cliente, "planos", id))) return false;
  await conferirRegionais(cliente, dados.regionais);
  const { error } = await cliente
    .from("planos")
    .update({ nome: dados.nome, descricao: dados.descricao, ordem: dados.ordem })
    .eq("id", id);
  if (error) falhou("planos", error);

  const { data: atuais, error: erroAtuais } = await cliente.from("plano_regionais").select("regional_id").eq("plano_id", id);
  if (erroAtuais) falhou("plano_regionais", erroAtuais);
  const tinha = new Set(atuais.map((a) => a.regional_id));
  const novas = dados.regionais.filter((r) => !tinha.has(r));
  if (novas.length > 0) {
    const { error: erroIncluir } = await cliente
      .from("plano_regionais")
      .insert(novas.map((regional_id) => ({ plano_id: id, regional_id })));
    if (erroIncluir) falhou("plano_regionais", erroIncluir);
  }
  const sairam = [...tinha].filter((r) => !dados.regionais.includes(r));
  if (sairam.length > 0) {
    const { error: erroRemover } = await cliente.from("plano_regionais").delete().eq("plano_id", id).in("regional_id", sairam);
    if (erroRemover) falhou("plano_regionais", erroRemover);
  }
  return true;
}

async function idsQueExistem(cliente: ClienteSupabase, tabela: "servicos" | "adicionais", ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const { data, error } = await cliente.from(tabela).select("id").in("id", ids);
  if (error) falhou(tabela, error);
  return new Set(data.map((l) => l.id));
}

async function conferirItensDaComposicao(cliente: ClienteSupabase, composicao: Composicao): Promise<void> {
  const servicos = composicao.servicos.map((s) => s.servico_id);
  const adicionais = composicao.adicionais.map((a) => a.adicional_id);
  const [servicosQueExistem, adicionaisQueExistem] = await Promise.all([
    idsQueExistem(cliente, "servicos", servicos),
    idsQueExistem(cliente, "adicionais", adicionais),
  ]);
  if (servicos.some((s) => !servicosQueExistem.has(s)) || adicionais.some((a) => !adicionaisQueExistem.has(a))) {
    throw new ErroHttp(400, "entrada_invalida", "Um dos serviços ou adicionais não existe mais. Recarregue a página.");
  }
}

async function gravarServicos(cliente: ClienteSupabase, planoId: string, regionalId: string, composicao: Composicao) {
  const linhas = comOrdem(composicao.servicos).map((s) => ({
    plano_id: planoId,
    regional_id: regionalId,
    servico_id: s.servico_id,
    detalhe: s.detalhe,
    ordem: s.ordem,
  }));
  if (linhas.length > 0) {
    const { error } = await cliente.from("plano_servicos").upsert(linhas, { onConflict: "plano_id,regional_id,servico_id" });
    if (error) falhou("plano_servicos", error);
  }
  const { data: atuais, error } = await cliente
    .from("plano_servicos")
    .select("servico_id")
    .eq("plano_id", planoId)
    .eq("regional_id", regionalId);
  if (error) falhou("plano_servicos", error);
  const ficam = new Set(linhas.map((l) => l.servico_id));
  const sairam = atuais.map((a) => a.servico_id).filter((s) => !ficam.has(s));
  if (sairam.length > 0) {
    const { error: erroRemover } = await cliente
      .from("plano_servicos")
      .delete()
      .eq("plano_id", planoId)
      .eq("regional_id", regionalId)
      .in("servico_id", sairam);
    if (erroRemover) falhou("plano_servicos", erroRemover);
  }
}

async function gravarAdicionais(cliente: ClienteSupabase, planoId: string, regionalId: string, composicao: Composicao) {
  const linhas = comOrdem(composicao.adicionais).map((a) => ({
    plano_id: planoId,
    regional_id: regionalId,
    adicional_id: a.adicional_id,
    preco_centavos: a.preco_centavos,
    ordem: a.ordem,
  }));
  if (linhas.length > 0) {
    const { error } = await cliente.from("plano_adicionais").upsert(linhas, { onConflict: "plano_id,regional_id,adicional_id" });
    if (error) falhou("plano_adicionais", error);
  }
  const { data: atuais, error } = await cliente
    .from("plano_adicionais")
    .select("adicional_id")
    .eq("plano_id", planoId)
    .eq("regional_id", regionalId);
  if (error) falhou("plano_adicionais", error);
  const ficam = new Set(linhas.map((l) => l.adicional_id));
  const sairam = atuais.map((a) => a.adicional_id).filter((a) => !ficam.has(a));
  if (sairam.length > 0) {
    const { error: erroRemover } = await cliente
      .from("plano_adicionais")
      .delete()
      .eq("plano_id", planoId)
      .eq("regional_id", regionalId)
      .in("adicional_id", sairam);
    if (erroRemover) falhou("plano_adicionais", erroRemover);
  }
}

export async function gravarComposicao(
  cliente: ClienteSupabase,
  planoId: string,
  regionalId: string,
  composicao: Composicao,
): Promise<boolean> {
  if (!(await existe(cliente, "planos", planoId))) return false;
  if (!(await existe(cliente, "regionais", regionalId))) return false;
  await conferirItensDaComposicao(cliente, composicao);
  await gravarServicos(cliente, planoId, regionalId, composicao);
  await gravarAdicionais(cliente, planoId, regionalId, composicao);
  return true;
}
