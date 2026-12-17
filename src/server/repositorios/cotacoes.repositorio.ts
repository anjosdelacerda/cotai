/*
 * Cotações. Ler é com a sessão (RLS: cada um vê as das suas negociações; o admin vê todas).
 * Gravar é a única operação com a chave secreta: o banco não dá INSERT em cotacoes ao login,
 * para ninguém gravar uma cotação com preço inventado pelo navegador. Quem grava é este servidor,
 * depois de recalcular tudo.
 */
import "server-only";
import type { Json } from "@/types/database.types";
import { inteiroOuNull, planoEscolhidoNoRetrato, textoOuNull } from "@/features/cotacoes/resumo";
import type { CotacaoCriada, CotacaoGravada, CotacaoNaLista, RetratoCotacao } from "@/features/cotacoes/types";
import { clienteSecreto } from "@/server/supabase/clienteSecreto";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { buscarTodas, ErroDeBanco } from "@/server/supabase/paginar";

export interface NovaCotacao {
  negociacaoId: string;
  criadaPor: string;
  retrato: RetratoCotacao;
}

export async function gravarCotacao({ negociacaoId, criadaPor, retrato }: NovaCotacao): Promise<CotacaoCriada> {
  // Chave secreta SÓ aqui: o INSERT em cotacoes não é permitido ao login (ver migration 0001).
  const { data, error } = await clienteSecreto()
    .from("cotacoes")
    .insert({
      negociacao_id: negociacaoId,
      criada_por: criadaPor,
      data_cotacao: retrato.data_cotacao,
      valida_ate: retrato.valida_ate,
      status: retrato.status,
      motivo: retrato.status === "fora_da_tabela" ? retrato.motivo : null,
      plano_escolhido: retrato.status === "ok" ? (retrato.plano_escolhido?.id ?? null) : null,
      // O retrato só tem texto, número, booleano, null, listas e objetos: cabe no jsonb sem conversão.
      retrato,
    })
    .select("id, numero")
    .single();
  if (error) throw new ErroDeBanco("cotacoes", error);
  return { id: data.id, numero: data.numero };
}

function ehRetrato(valor: Json): valor is RetratoCotacao & Json {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor) && valor.versao === 1;
}

/** Lê a cotação gravada, como foi gravada. null se não existe para quem pediu. */
export async function lerCotacao(cliente: ClienteSupabase, id: string): Promise<CotacaoGravada | null> {
  const { data, error } = await cliente
    .from("cotacoes")
    .select("id, numero, negociacao_id, criada_em, data_cotacao, valida_ate, status, motivo, plano_escolhido, retrato")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new ErroDeBanco("cotacoes", error);
  if (!data) return null;
  if (!ehRetrato(data.retrato)) throw new Error(`Cotação ${id} com retrato em versão desconhecida.`);
  return { ...data, retrato: data.retrato };
}

/**
 * Lista de cotações que quem pediu pode ver (RLS), mais recentes primeiro.
 * Do retrato vêm só os campos que a lista mostra; dos planos, só nome e mensalidade final do escolhido.
 */
export async function listarCotacoes(cliente: ClienteSupabase): Promise<CotacaoNaLista[]> {
  const linhas = await buscarTodas("cotacoes", (de, ate) =>
    cliente
      .from("cotacoes")
      .select(
        `id, numero, criada_em, negociacao_id, status, motivo, valida_ate, plano_escolhido,
         cliente_nome:retrato->cliente->>nome,
         marca:retrato->veiculo->>marca,
         modelo:retrato->veiculo->>modelo,
         ano_modelo:retrato->veiculo->ano_modelo,
         cotado_por:retrato->cotado_por->>nome,
         planos:retrato->planos`,
      )
      .order("numero", { ascending: false })
      .range(de, ate),
  );

  return linhas.map((c) => ({
    id: c.id,
    numero: c.numero,
    criada_em: c.criada_em,
    negociacao_id: c.negociacao_id,
    status: c.status,
    motivo: c.motivo,
    valida_ate: c.valida_ate,
    cliente: { nome: textoOuNull(c.cliente_nome) ?? "" },
    veiculo: {
      marca: textoOuNull(c.marca) ?? "",
      modelo: textoOuNull(c.modelo) ?? "",
      ano_modelo: inteiroOuNull(c.ano_modelo),
    },
    plano: planoEscolhidoNoRetrato(c.planos, c.plano_escolhido),
    cotado_por: textoOuNull(c.cotado_por),
  }));
}
