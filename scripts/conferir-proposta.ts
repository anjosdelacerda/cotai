/*
 * Prova a proposta pública e o registro de envio com o app rodando (npm run proposta:conferir).
 * Endereço: ACESSO_URL (padrão http://localhost:3000). Usuários: variáveis TESTE_.
 * Usa as cotações que já existem e não cria nenhuma. O registro de envio muda
 * negociacoes.proposta_enviada_em: no fim, devolve o valor que cada uma tinha, mesmo se algo falhar.
 * Não imprime e-mail, senha, cookie, token, chave, celular nem código público.
 */
import { randomBytes } from "node:crypto";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import type { UsuarioSessao } from "@/features/auth/types";
import type { RetratoCotacao } from "@/features/cotacoes/types";
import { situacaoDaValidade } from "@/features/cotacoes/validade";
import { formatarPlaca, mascararCelular } from "@/features/negociacoes/campos";
import { criarClienteSecreto, type ClienteSupabase } from "@/server/supabase/criarClienteSecreto";
import { exigir, executar } from "./apoio/ambiente";
import {
  encerrar,
  entrar,
  esperarErroJson,
  esperarStatus,
  exigirAppNoAr,
  Navegador,
  verificar,
  type Credenciais,
} from "./apoio/navegador";

interface CotacaoExistente {
  id: string;
  numero: number;
  status: "ok" | "fora_da_tabela";
  valida_ate: string | null;
  codigo_publico: string;
  negociacao_id: string;
  vendedor_id: string;
  retrato: RetratoCotacao;
  cliente: { celular: string; email: string | null };
  placa: string | null;
}

/** proposta_enviada_em de antes, por negociação: a limpeza devolve exatamente estes valores. */
const originais = new Map<string, string | null>();

async function lerCotacoes(secreto: ClienteSupabase): Promise<CotacaoExistente[]> {
  const { data, error } = await secreto
    .from("cotacoes")
    .select(
      `id, numero, status, valida_ate, codigo_publico, negociacao_id, retrato,
       negociacoes!inner ( vendedor_id, placa, clientes!inner ( celular, email ) )`,
    )
    .order("numero", { ascending: false })
    .limit(500);
  if (error) throw new Error(`ler as cotações: ${error.message}`);
  return data.map((c) => ({
    id: c.id,
    numero: c.numero,
    status: c.status,
    valida_ate: c.valida_ate,
    codigo_publico: c.codigo_publico,
    negociacao_id: c.negociacao_id,
    vendedor_id: c.negociacoes.vendedor_id,
    retrato: c.retrato as unknown as RetratoCotacao,
    cliente: c.negociacoes.clientes,
    placa: c.negociacoes.placa,
  }));
}

async function lerEnvio(secreto: ClienteSupabase, negociacaoId: string): Promise<{ proposta_enviada_em: string | null; etapa: string }> {
  const { data, error } = await secreto
    .from("negociacoes")
    .select("proposta_enviada_em, etapa")
    .eq("id", negociacaoId)
    .single();
  if (error) throw new Error(`ler a negociação: ${error.message}`);
  return data;
}

/** Guarda o valor de antes, uma vez por negociação, antes de qualquer pedido que possa mudá-lo. */
async function guardarOriginal(secreto: ClienteSupabase, negociacaoId: string): Promise<void> {
  if (originais.has(negociacaoId)) return;
  originais.set(negociacaoId, (await lerEnvio(secreto, negociacaoId)).proposta_enviada_em);
}

const proposta = (nav: Navegador, codigo: string) => nav.pedir(`/proposta/${codigo}`);
const envio = (nav: Navegador, id: string) => nav.pedir(`/api/cotacoes/${id}/envio`, { method: "POST" });

/** Textos do cliente que não podem aparecer no HTML, em todas as formas que a tela usaria. */
function proibidos(c: CotacaoExistente): { rotulo: string; texto: string }[] {
  const lista: { rotulo: string; texto: string }[] = [];
  for (const celular of new Set([c.cliente.celular, c.retrato.cliente.celular])) {
    lista.push({ rotulo: "celular do cliente", texto: celular });
    lista.push({ rotulo: "celular do cliente (com máscara)", texto: mascararCelular(celular) });
  }
  for (const email of new Set([c.cliente.email, c.retrato.cliente.email])) {
    if (email) lista.push({ rotulo: "e-mail do cliente", texto: email });
  }
  for (const placa of new Set([c.placa, c.retrato.veiculo.placa])) {
    if (placa) {
      lista.push({ rotulo: "placa", texto: placa });
      lista.push({ rotulo: "placa (formatada)", texto: formatarPlaca(placa) });
    }
  }
  return lista;
}

async function conferirProposta(anonimo: Navegador, c: CotacaoExistente, rotulo: string): Promise<string> {
  const resposta = await proposta(anonimo, c.codigo_publico);
  const html = await resposta.text();
  verificar(`${rotulo}: abre sem login com 200`, esperarStatus(resposta, 200));
  verificar(`${rotulo}: é HTML`, (resposta.headers.get("content-type") ?? "").includes("text/html") ? [] : ["não é HTML"]);

  const vazados = proibidos(c)
    .filter(({ texto }) => html.includes(texto))
    .map(({ rotulo: r }) => `contém ${r}`);
  verificar(`${rotulo}: o HTML não contém celular, e-mail nem placa do cliente`, vazados);

  verificar(`${rotulo}: noindex no cabeçalho e na página, e no-referrer`, [
    ...(/noindex/i.test(resposta.headers.get("x-robots-tag") ?? "") ? [] : ["sem X-Robots-Tag noindex"]),
    ...(/<meta[^>]+name="robots"[^>]+noindex/i.test(html) ? [] : ["sem meta robots noindex"]),
    ...(resposta.headers.get("referrer-policy") === "no-referrer" ? [] : ["sem Referrer-Policy no-referrer"]),
  ]);
  const numero = String(c.numero).padStart(6, "0");
  verificar(`${rotulo}: título "Proposta nº ${numero}"`, html.includes(`<title>Proposta nº ${numero}</title>`) ? [] : ["título diferente"]);
  verificar(
    `${rotulo}: não traz base, tabela nem regional`,
    [c.retrato.base.nome, c.retrato.tabela.nome, c.retrato.regional.nome]
      .filter((nome) => html.includes(`>${nome}<`))
      .map((nome) => `contém ${nome}`),
  );
  return html;
}

executar(async () => {
  const credVendedor: Credenciais = { email: exigir("TESTE_VENDEDOR_EMAIL"), senha: exigir("TESTE_VENDEDOR_SENHA") };
  const secreto = criarClienteSecreto({
    url: exigir("NEXT_PUBLIC_SUPABASE_URL"),
    chaveSecreta: exigir("SUPABASE_SECRET_KEY"),
  });

  await exigirAppNoAr();
  console.log("Conferência da proposta pública");
  console.log("Usa as cotações que já existem (não cria nenhuma) e devolve proposta_enviada_em no fim.");

  const vendedor = new Navegador();
  const anonimo = new Navegador();
  if ((await entrar(vendedor, credVendedor)).status !== 200) throw new Error("Não consegui entrar como vendedor.");

  const { count: antes } = await secreto.from("cotacoes").select("id", { count: "exact", head: true });

  try {
    const eu = (await (await vendedor.pedir("/api/sessao")).json()) as UsuarioSessao;
    const cotacoes = await lerCotacoes(secreto);
    const hoje = dataEmSaoPaulo(new Date());
    const situacao = (c: CotacaoExistente) => situacaoDaValidade(c.valida_ate, hoje);

    const minhaValida = cotacoes.find((c) => c.vendedor_id === eu.id && c.status === "ok" && situacao(c) === "valida");
    const minhaVencida = cotacoes.find((c) => c.vendedor_id === eu.id && c.status === "ok" && situacao(c) === "vencida");
    const minhaFora = cotacoes.find((c) => c.vendedor_id === eu.id && c.status === "fora_da_tabela");
    const deOutro = cotacoes.find((c) => c.vendedor_id !== eu.id && c.status === "ok");
    const qualquerOk = minhaValida ?? minhaVencida ?? cotacoes.find((c) => c.status === "ok");

    console.log("\n1. A proposta abre sem login");
    if (!qualquerOk) throw new Error("Não há nenhuma cotação com planos no banco para conferir.");
    const html = await conferirProposta(anonimo, qualquerOk, `proposta nº ${qualquerOk.numero}`);
    verificar("mostra o nome do vendedor da negociação", await (async () => {
      const { data, error } = await secreto.from("perfis").select("nome").eq("id", qualquerOk.vendedor_id).single();
      if (error) return [error.message];
      return html.includes(data.nome) ? [] : ["o nome do vendedor não aparece"];
    })());
    verificar("tem o botão Falar no WhatsApp com wa.me", html.includes("Falar no WhatsApp") && html.includes("https://wa.me/55") ? [] : ["sem o botão"]);
    // Erro de hidratação: ícone do MUI passado como prop por componente do servidor não saía no HTML do servidor.
    verificar("o servidor já desenha o ícone do WhatsApp, e a etiqueta Escolhido não tem ícone do MUI", [
      ...(html.includes('data-testid="WhatsAppIcon"') ? [] : ["o ícone do WhatsApp não veio no HTML do servidor"]),
      ...(html.includes("MuiChip") ? ["ainda há Chip do MUI na proposta"] : []),
    ]);
    if (minhaVencida) {
      const vencida = await (await proposta(anonimo, minhaVencida.codigo_publico)).text();
      verificar("vencida: mostra o aviso e continua com os planos", [
        ...(vencida.includes("Esta proposta venceu em") ? [] : ["sem o aviso"]),
        ...(vencida.includes("Seus planos") ? [] : ["sem os planos"]),
      ]);
    } else console.log("  (sem cotação vencida do vendedor: aviso de vencida não conferido aqui)");
    if (minhaFora) {
      const foraResposta = await proposta(anonimo, minhaFora.codigo_publico);
      const fora = await foraResposta.text();
      verificar("fora da tabela: 200, sem planos e com o contato do vendedor", [
        ...esperarStatus(foraResposta, 200),
        ...(fora.includes("No momento não temos um plano para este veículo") ? [] : ["sem a frase"]),
        ...(fora.includes("Seus planos") ? ["mostrou planos"] : []),
        ...(fora.includes("Seu vendedor") ? [] : ["sem o vendedor"]),
        ...(minhaFora.retrato.status === "fora_da_tabela" && fora.includes(minhaFora.retrato.mensagem) ? ["mostrou o motivo interno"] : []),
      ]);
    } else console.log("  (sem cotação fora da tabela do vendedor: não conferido aqui)");

    console.log("\n2. Código errado ou mal formado: 404 amigável");
    for (const [descricao, codigo] of [
      ["código que não existe", randomBytes(32).toString("hex")],
      ["código mal formado", "abc123"],
      ["código com letra maiúscula", qualquerOk.codigo_publico.toUpperCase().replace(/[0-9]/g, "A")],
    ] as const) {
      const resposta = await proposta(anonimo, codigo);
      const corpo = await resposta.text();
      verificar(`${descricao}: 404 com a mensagem e noindex`, [
        ...esperarStatus(resposta, 404),
        ...(corpo.includes("Não encontramos esta proposta. Confira o link com o seu vendedor.") ? [] : ["sem a mensagem"]),
        ...(/noindex/i.test(resposta.headers.get("x-robots-tag") ?? "") ? [] : ["sem noindex"]),
      ]);
    }

    console.log("\n3. Registrar envio");
    const alvo = minhaValida ?? qualquerOk;
    await guardarOriginal(secreto, alvo.negociacao_id);
    verificar("sem login: 401", await esperarErroJson(await envio(anonimo, alvo.id), 401, "nao_autenticado"));
    verificar(
      "sem login: proposta_enviada_em não mudou",
      (await lerEnvio(secreto, alvo.negociacao_id)).proposta_enviada_em === originais.get(alvo.negociacao_id) ? [] : ["mudou"],
    );

    if (deOutro) {
      await guardarOriginal(secreto, deOutro.negociacao_id);
      verificar("cotação de outro vendedor: 404", await esperarErroJson(await envio(vendedor, deOutro.id), 404, "nao_encontrado"));
      verificar(
        "e a negociação dele não mudou",
        (await lerEnvio(secreto, deOutro.negociacao_id)).proposta_enviada_em === originais.get(deOutro.negociacao_id) ? [] : ["mudou"],
      );
    } else {
      console.log("  (NÃO CONFERIDO: não há cotação de outro vendedor no banco, e este script não cria cotação.");
      console.log("   Gere uma cotação com o admin ou com outro vendedor e rode de novo.)");
    }

    verificar(
      "cotação que não existe: 404",
      await esperarErroJson(await envio(vendedor, "00000000-0000-4000-8000-000000000000"), 404, "nao_encontrado"),
    );
    verificar("id que não é uuid: 404", await esperarErroJson(await envio(vendedor, "nao-e-uuid"), 404, "nao_encontrado"));

    if (minhaVencida) {
      await guardarOriginal(secreto, minhaVencida.negociacao_id);
      verificar("vencida: 409 cotacao_vencida", await esperarErroJson(await envio(vendedor, minhaVencida.id), 409, "cotacao_vencida"));
    }
    if (minhaFora) {
      await guardarOriginal(secreto, minhaFora.negociacao_id);
      verificar("fora da tabela: 409 fora_da_tabela", await esperarErroJson(await envio(vendedor, minhaFora.id), 409, "fora_da_tabela"));
    }

    if (minhaValida) {
      const etapaAntes = (await lerEnvio(secreto, minhaValida.negociacao_id)).etapa;
      const inicio = Date.now();
      const resposta = await envio(vendedor, minhaValida.id);
      const problemas = esperarStatus(resposta, 200);
      const depois = await lerEnvio(secreto, minhaValida.negociacao_id);
      const gravado = depois.proposta_enviada_em ? new Date(depois.proposta_enviada_em).getTime() : 0;
      // Margem para relógios um pouco diferentes entre esta máquina e o servidor.
      if (Math.abs(gravado - inicio) > 120_000) problemas.push("a hora gravada não é a de agora");
      if (depois.etapa !== etapaAntes) problemas.push(`a etapa mudou para ${depois.etapa}`);
      verificar("do próprio vendedor, válida: 200, grava a hora e não muda a etapa", problemas);
    } else console.log("  (sem cotação válida do vendedor: registro com sucesso não conferido aqui)");
  } finally {
    console.log("\n4. Limpeza");
    const problemas: string[] = [];
    for (const [negociacaoId, valor] of originais) {
      const { error } = await secreto.from("negociacoes").update({ proposta_enviada_em: valor }).eq("id", negociacaoId);
      if (error) problemas.push(error.message);
      else if ((await lerEnvio(secreto, negociacaoId)).proposta_enviada_em !== valor) problemas.push("não voltou ao valor de antes");
    }
    verificar(`proposta_enviada_em voltou ao valor de antes (${originais.size} negociação(ões))`, problemas);
    const { count: depois } = await secreto.from("cotacoes").select("id", { count: "exact", head: true });
    verificar("nenhuma cotação foi criada", antes === depois ? [] : [`antes ${antes}, depois ${depois}`]);
    await vendedor.pedir("/api/sessao", { method: "DELETE" });
  }

  encerrar();
});
