/*
 * Negociações e clientes. Tudo com o cliente da sessão: o RLS decide o que cada pessoa vê e grava.
 * Negociação que o RLS esconde (de outro vendedor) é tratada como inexistente: 404.
 */
import "server-only";
import { normalizar } from "@/domain/cotacao/normalizar";
import type {
  DadosCliente,
  DadosNegociacao,
  DadosVeiculo,
  Negociacao,
} from "@/features/negociacoes/types";
import { ErroDeBanco } from "@/server/supabase/paginar";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";

const COLUNAS_DA_NEGOCIACAO = `
  id, etapa, criada_em, base_id, tipo, marca, modelo, ano_modelo, valor_fipe_centavos, uf, placa,
  bases ( nome ),
  clientes ( id, nome, celular, email ),
  cotacoes ( id, numero, criada_em, data_cotacao, valida_ate, status, motivo, plano_escolhido )
`;

/** Reaproveita o cliente deste vendedor com o mesmo celular e o mesmo nome (sem diferenciar maiúsculas e acentos). */
async function acharOuCriarCliente(
  cliente: ClienteSupabase,
  usuarioId: string,
  dados: DadosCliente,
): Promise<string> {
  const { data: mesmos, error } = await cliente
    .from("clientes")
    .select("id, nome")
    .eq("cadastrado_por", usuarioId)
    .eq("celular", dados.celular)
    .order("criado_em");
  if (error) throw new ErroDeBanco("clientes", error);

  const mesmoNome = mesmos.find((c) => normalizar(c.nome) === normalizar(dados.nome));
  if (mesmoNome) {
    // Atualiza o e-mail se agora veio um.
    if (dados.email) {
      const { error: erroEmail } = await cliente.from("clientes").update({ email: dados.email }).eq("id", mesmoNome.id);
      if (erroEmail) throw new ErroDeBanco("clientes", erroEmail);
    }
    return mesmoNome.id;
  }

  const { data: novo, error: erroNovo } = await cliente
    .from("clientes")
    .insert({ nome: dados.nome, celular: dados.celular, email: dados.email, cadastrado_por: usuarioId })
    .select("id")
    .single();
  if (erroNovo) throw new ErroDeBanco("clientes", erroNovo);
  return novo.id;
}

function colunasDoVeiculo(veiculo: DadosVeiculo) {
  return {
    tipo: veiculo.tipo,
    marca: veiculo.marca,
    modelo: veiculo.modelo,
    ano_modelo: veiculo.ano_modelo,
    valor_fipe_centavos: veiculo.valor_fipe_centavos,
    uf: veiculo.uf,
    placa: veiculo.placa,
  };
}

export async function criarNegociacao(
  cliente: ClienteSupabase,
  usuarioId: string,
  dados: DadosNegociacao,
): Promise<string> {
  const clienteId = await acharOuCriarCliente(cliente, usuarioId, dados.cliente);
  const { data, error } = await cliente
    .from("negociacoes")
    .insert({
      cliente_id: clienteId,
      vendedor_id: usuarioId,
      base_id: dados.base,
      etapa: "novo_lead",
      ...colunasDoVeiculo(dados.veiculo),
    })
    .select("id")
    .single();
  if (error) throw new ErroDeBanco("negociacoes", error);
  return data.id;
}

export async function lerNegociacao(cliente: ClienteSupabase, id: string): Promise<Negociacao | null> {
  const { data, error } = await cliente.from("negociacoes").select(COLUNAS_DA_NEGOCIACAO).eq("id", id).maybeSingle();
  if (error) throw new ErroDeBanco("negociacoes", error);
  if (!data || !data.clientes) return null;

  return {
    id: data.id,
    etapa: data.etapa,
    criada_em: data.criada_em,
    base: { id: data.base_id, nome: data.bases?.nome ?? null },
    cliente: {
      id: data.clientes.id,
      nome: data.clientes.nome,
      celular: data.clientes.celular,
      email: data.clientes.email,
    },
    veiculo: {
      tipo: data.tipo,
      marca: data.marca,
      modelo: data.modelo,
      ano_modelo: data.ano_modelo,
      valor_fipe_centavos: data.valor_fipe_centavos,
      uf: data.uf,
      placa: data.placa,
    },
    cotacoes: [...data.cotacoes].sort((a, b) => b.numero - a.numero),
  };
}

export interface Correcao {
  base?: string;
  cliente?: DadosCliente;
  veiculo?: DadosVeiculo;
}

/** Corrige cliente, veículo ou base. Devolve false se a negociação não existe para quem pediu. */
export async function corrigirNegociacao(cliente: ClienteSupabase, id: string, correcao: Correcao): Promise<boolean> {
  const atual = await lerNegociacao(cliente, id);
  if (!atual) return false;

  if (correcao.base !== undefined || correcao.veiculo !== undefined) {
    const { data, error } = await cliente
      .from("negociacoes")
      .update({
        ...(correcao.base !== undefined ? { base_id: correcao.base } : {}),
        ...(correcao.veiculo !== undefined ? colunasDoVeiculo(correcao.veiculo) : {}),
      })
      .eq("id", id)
      .select("id");
    if (error) throw new ErroDeBanco("negociacoes", error);
    if (data.length === 0) return false;
  }

  if (correcao.cliente !== undefined) {
    const { data, error } = await cliente
      .from("clientes")
      .update({ nome: correcao.cliente.nome, celular: correcao.cliente.celular, email: correcao.cliente.email })
      .eq("id", atual.cliente.id)
      .select("id");
    if (error) throw new ErroDeBanco("clientes", error);
    if (data.length === 0) return false;
  }
  return true;
}

/** Novo lead passa para Cotação. Nunca volta uma etapa que já avançou. */
export async function avancarParaCotacao(cliente: ClienteSupabase, id: string): Promise<void> {
  const { error } = await cliente
    .from("negociacoes")
    .update({ etapa: "cotacao" })
    .eq("id", id)
    .eq("etapa", "novo_lead");
  if (error) throw new ErroDeBanco("negociacoes", error);
}

/**
 * Anota a hora em que a proposta foi enviada pelo WhatsApp (a hora do servidor, nunca a do navegador).
 * Não mexe na etapa. null se a negociação não existe para quem pediu (RLS).
 */
export async function registrarEnvioDaProposta(
  cliente: ClienteSupabase,
  id: string,
  agora: Date,
): Promise<{ proposta_enviada_em: string } | null> {
  const { data, error } = await cliente
    .from("negociacoes")
    .update({ proposta_enviada_em: agora.toISOString() })
    .eq("id", id)
    .select("proposta_enviada_em")
    .maybeSingle();
  if (error) throw new ErroDeBanco("negociacoes", error);
  if (!data?.proposta_enviada_em) return null;
  return { proposta_enviada_em: data.proposta_enviada_em };
}
