import "server-only";
import type { NextRequest } from "next/server";
import { z } from "zod";
import { esquemaAdicional, esquemaBase, esquemaRegional, esquemaServico } from "@/features/configuracao/esquemas";
import { erros, responderJson } from "@/server/http/respostas";
import { rota } from "@/server/http/rota";
import { lerCorpo } from "@/server/http/validar";
import {
  alterarAdicional,
  alterarBase,
  alterarRegional,
  alterarServico,
  criarAdicional,
  criarBase,
  criarRegional,
  criarServico,
  excluirItem,
  listarAdicionais,
  listarBases,
  listarRegionais,
  listarServicos,
  type CadastroComExclusao,
} from "@/server/repositorios/configuracao.repositorio";
import { exigirAdmin } from "@/server/sessao";
import type { ClienteSupabase } from "@/server/supabase/criarClienteSecreto";

interface Cadastro<T, D> {
  recurso: CadastroComExclusao;
  naoEncontrado: string;
  esquema: z.ZodType<D>;
  listar: (cliente: ClienteSupabase) => Promise<T[]>;
  criar: (cliente: ClienteSupabase, dados: D) => Promise<string>;
  alterar: (cliente: ClienteSupabase, id: string, dados: D) => Promise<boolean>;
}

interface ContextoDoItem {
  params: Promise<{ id: string }>;
}

export const esquemaIdDeCadastro = z.string().min(1).max(120);

export function rotasDaLista<T, D>(cadastro: Cadastro<T, D>) {
  return {
    GET: rota(async () => {
      const { cliente } = await exigirAdmin();
      return responderJson<T[]>(await cadastro.listar(cliente));
    }),
    POST: rota(async (request: NextRequest) => {
      const { cliente } = await exigirAdmin();
      const dados = await lerCorpo(request, cadastro.esquema);
      return responderJson({ id: await cadastro.criar(cliente, dados) }, 201);
    }),
  };
}

export function rotasDoItem<T, D>(cadastro: Cadastro<T, D>) {
  const idDoContexto = async (contexto: ContextoDoItem) => {
    const { id } = await contexto.params;
    if (!esquemaIdDeCadastro.safeParse(id).success) throw erros.naoEncontrado(cadastro.naoEncontrado);
    return id;
  };
  return {
    PATCH: rota(async (request: NextRequest, contexto: ContextoDoItem) => {
      const { cliente } = await exigirAdmin();
      const id = await idDoContexto(contexto);
      const dados = await lerCorpo(request, cadastro.esquema);
      if (!(await cadastro.alterar(cliente, id, dados))) throw erros.naoEncontrado(cadastro.naoEncontrado);
      return responderJson({ id });
    }),
    DELETE: rota(async (_request: NextRequest, contexto: ContextoDoItem) => {
      const { cliente } = await exigirAdmin();
      const id = await idDoContexto(contexto);
      if (!(await excluirItem(cliente, cadastro.recurso, id))) throw erros.naoEncontrado(cadastro.naoEncontrado);
      return responderJson({ id });
    }),
  };
}

export const REGIONAIS = {
  recurso: "regionais",
  naoEncontrado: "Regional não encontrada.",
  esquema: esquemaRegional,
  listar: listarRegionais,
  criar: criarRegional,
  alterar: alterarRegional,
} satisfies Cadastro<unknown, z.infer<typeof esquemaRegional>>;

export const BASES = {
  recurso: "bases",
  naoEncontrado: "Base não encontrada.",
  esquema: esquemaBase,
  listar: listarBases,
  criar: criarBase,
  alterar: alterarBase,
} satisfies Cadastro<unknown, z.infer<typeof esquemaBase>>;

export const SERVICOS = {
  recurso: "servicos",
  naoEncontrado: "Serviço não encontrado.",
  esquema: esquemaServico,
  listar: listarServicos,
  criar: criarServico,
  alterar: alterarServico,
} satisfies Cadastro<unknown, z.infer<typeof esquemaServico>>;

export const ADICIONAIS = {
  recurso: "adicionais",
  naoEncontrado: "Adicional não encontrado.",
  esquema: esquemaAdicional,
  listar: listarAdicionais,
  criar: criarAdicional,
  alterar: alterarAdicional,
} satisfies Cadastro<unknown, z.infer<typeof esquemaAdicional>>;
