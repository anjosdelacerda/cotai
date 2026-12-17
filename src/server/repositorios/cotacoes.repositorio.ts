/*
 * Cotações. Ler é com a sessão (RLS: cada um vê as das suas negociações; o admin vê todas).
 * A chave secreta só entra em dois lugares:
 *   - gravar: o banco não dá INSERT em cotacoes ao login, para ninguém gravar uma cotação com preço
 *     inventado pelo navegador. Quem grava é este servidor, depois de recalcular tudo;
 *   - a proposta pública (sem login), que busca só pelo codigo_publico e devolve a PropostaPublica,
 *     montada campo a campo, nunca o retrato inteiro.
 */
import "server-only";
import type { Json } from "@/types/database.types";
import { inteiroOuNull, planoEscolhidoNoRetrato, textoOuNull } from "@/features/cotacoes/resumo";
import type { CotacaoCriada, CotacaoGravada, CotacaoNaLista, RetratoCotacao } from "@/features/cotacoes/types";
import { montarPropostaPublica } from "@/features/propostas/montar";
import type { PropostaPublica } from "@/features/propostas/types";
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
    .select(
      `id, numero, negociacao_id, criada_em, data_cotacao, valida_ate, status, motivo, plano_escolhido, retrato,
       codigo_publico, negociacoes ( clientes ( celular ) )`,
    )
    .eq("id", id)
    .maybeSingle();
  if (error) throw new ErroDeBanco("cotacoes", error);
  if (!data) return null;
  if (!ehRetrato(data.retrato)) throw new Error(`Cotação ${id} com retrato em versão desconhecida.`);
  const { negociacoes, ...cotacao } = data;
  return { ...cotacao, retrato: data.retrato, celular_do_cliente: negociacoes?.clientes?.celular ?? null };
}

/** O que a rota de envio precisa saber da cotação. null se não existe para quem pediu (RLS). */
export interface CotacaoParaEnvio {
  negociacao_id: string;
  status: CotacaoGravada["status"];
  valida_ate: string | null;
}

export async function lerCotacaoParaEnvio(cliente: ClienteSupabase, id: string): Promise<CotacaoParaEnvio | null> {
  const { data, error } = await cliente
    .from("cotacoes")
    .select("negociacao_id, status, valida_ate")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new ErroDeBanco("cotacoes", error);
  return data;
}

/**
 * A proposta pública, pelo codigo_publico, com a chave secreta (quem abre não tem login).
 * O vendedor é o da negociação, com nome e WhatsApp de hoje. null se o código não existe.
 * O código já chega conferido (64 hexadecimais) pela página.
 */
export async function lerPropostaPublica(codigo: string, hoje: string): Promise<PropostaPublica | null> {
  const { data, error } = await clienteSecreto()
    .from("cotacoes")
    .select("numero, retrato, negociacoes!inner ( perfis!inner ( nome, whatsapp ) )")
    .eq("codigo_publico", codigo)
    .maybeSingle();
  if (error) throw new ErroDeBanco("cotacoes (proposta)", error);
  if (!data) return null;
  if (!ehRetrato(data.retrato)) throw new Error(`Proposta ${data.numero} com retrato em versão desconhecida.`);
  const { perfis: vendedor } = data.negociacoes;
  return montarPropostaPublica({
    numero: data.numero,
    retrato: data.retrato,
    vendedor: { nome: vendedor.nome, whatsapp: vendedor.whatsapp },
    hoje,
  });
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
        `id, numero, criada_em, negociacao_id, status, motivo, valida_ate, plano_escolhido, codigo_publico,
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
    codigo_publico: c.codigo_publico,
  }));
}
