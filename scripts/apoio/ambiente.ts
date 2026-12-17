export function exigir(nome: string): string {
  const valor = process.env[nome];
  if (valor === undefined || valor.trim() === "") {
    throw new Error(`Falta a variável ${nome} no .env.local.`);
  }
  return valor;
}

export function executar(principal: () => Promise<void>): void {
  principal().catch((erro: unknown) => {
    console.error(`\nERRO: ${erro instanceof Error ? erro.message : String(erro)}`);
    process.exit(1);
  });
}
