/*
 * Cria (ou atualiza) os dois usuários de teste e seus perfis (npm run banco:usuarios).
 * E-mail, senha e WhatsApp vêm das variáveis TESTE_; nada disso é impresso.
 */
import type { User } from "@supabase/supabase-js";
import { criarClienteSecreto } from "@/server/supabase/criarClienteSecreto";
import type { Database } from "@/types/database.types";
import { exigir, executar } from "./apoio/ambiente";

type Papel = Database["public"]["Enums"]["papel_usuario"];

interface UsuarioDeTeste {
  papel: Papel;
  nome: string;
  email: string;
  senha: string;
}

const BASE_DOS_USUARIOS = "ligados-internos";
const POR_PAGINA = 1000;

const cliente = criarClienteSecreto({
  url: exigir("NEXT_PUBLIC_SUPABASE_URL"),
  chaveSecreta: exigir("SUPABASE_SECRET_KEY"),
});

/** Guarda só DDD e número: tira o que não é dígito e o 55 do Brasil, se vier. */
export function whatsappSemPais(valor: string): string {
  const digitos = valor.replace(/\D/g, "");
  const semPais = digitos.startsWith("55") && digitos.length >= 12 ? digitos.slice(2) : digitos;
  if (!/^\d{10,11}$/.test(semPais)) {
    throw new Error("TESTE_WHATSAPP precisa ter DDD e número (10 ou 11 dígitos, com ou sem 55).");
  }
  return semPais;
}

async function acharPorEmail(email: string): Promise<User | null> {
  const procurado = email.trim().toLowerCase();
  for (let pagina = 1; ; pagina++) {
    const { data, error } = await cliente.auth.admin.listUsers({ page: pagina, perPage: POR_PAGINA });
    if (error) throw new Error(`Falhou ao listar usuários: ${error.message}`);
    const achado = data.users.find((u) => u.email?.toLowerCase() === procurado);
    if (achado) return achado;
    if (data.users.length < POR_PAGINA) return null;
  }
}

async function garantirUsuario(usuario: UsuarioDeTeste, whatsapp: string): Promise<void> {
  const existente = await acharPorEmail(usuario.email);
  let id: string;

  if (existente) {
    const { error } = await cliente.auth.admin.updateUserById(existente.id, {
      password: usuario.senha,
      email_confirm: true,
    });
    if (error) throw new Error(`Falhou ao atualizar o ${usuario.papel}: ${error.message}`);
    id = existente.id;
  } else {
    const { data, error } = await cliente.auth.admin.createUser({
      email: usuario.email,
      password: usuario.senha,
      email_confirm: true,
    });
    if (error) throw new Error(`Falhou ao criar o ${usuario.papel}: ${error.message}`);
    id = data.user.id;
  }

  const { error } = await cliente.from("perfis").upsert(
    {
      id,
      nome: usuario.nome,
      whatsapp,
      papel: usuario.papel,
      base_id: BASE_DOS_USUARIOS,
      ativo: true,
    },
    { onConflict: "id" },
  );
  if (error) throw new Error(`Falhou ao gravar o perfil do ${usuario.papel}: ${error.message}`);

  console.log(`  ${usuario.papel}: ${existente ? "atualizado" : "criado"} (login e perfil)`);
}

executar(async () => {
  const whatsapp = whatsappSemPais(exigir("TESTE_WHATSAPP"));
  const usuarios: UsuarioDeTeste[] = [
    {
      papel: "vendedor",
      nome: "Fernando Lacerda",
      email: exigir("TESTE_VENDEDOR_EMAIL"),
      senha: exigir("TESTE_VENDEDOR_SENHA"),
    },
    {
      papel: "admin",
      nome: "Fernando Lacerda (Admin)",
      email: exigir("TESTE_ADMIN_EMAIL"),
      senha: exigir("TESTE_ADMIN_SENHA"),
    },
  ];

  console.log("Usuários de teste:");
  for (const usuario of usuarios) await garantirUsuario(usuario, whatsapp);
});
