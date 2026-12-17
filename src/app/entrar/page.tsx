import type { Metadata } from "next";
import { redirect } from "next/navigation";
import TelaEntrar from "@/features/auth/components/TelaEntrar";
import { caminhoDeVolta } from "@/features/auth/caminhoDeVolta";
import { situacaoDaSessao } from "@/server/sessao";

export const metadata: Metadata = { title: "Entrar" };

const texto = (valor: string | string[] | undefined): string | null =>
  typeof valor === "string" ? valor : null;

export default async function Entrar({ searchParams }: PageProps<"/entrar">) {
  const parametros = await searchParams;
  const volta = texto(parametros.volta);
  const situacao = await situacaoDaSessao();

  // Só quem tem perfil ativo é levado adiante; desativado fica aqui (sem ida e volta).
  if (situacao.tipo === "ativo") redirect(caminhoDeVolta(volta));

  return (
    <TelaEntrar
      volta={volta}
      avisoDesativado={situacao.tipo === "desativado" || texto(parametros.motivo) === "desativado"}
      limparSessao={situacao.tipo === "desativado"}
    />
  );
}
