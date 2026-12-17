export function chaveDeBusca(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\s\-./]/g, "");
}

function palavras(busca: string): string[] {
  return busca
    .split(/\s+/)
    .map(chaveDeBusca)
    .filter((palavra) => palavra !== "");
}

export function combina(nome: string, busca: string): boolean {
  const alvo = chaveDeBusca(nome);
  return palavras(busca).every((palavra) => alvo.includes(palavra));
}

export function filtrarPorNome<T>(opcoes: readonly T[], busca: string, nome: (opcao: T) => string, limite = 80): T[] {
  if (palavras(busca).length === 0) return opcoes.slice(0, limite);
  const inicio = chaveDeBusca(busca);
  const achadas = opcoes.filter((opcao) => combina(nome(opcao), busca));
  const primeiro = achadas.filter((opcao) => chaveDeBusca(nome(opcao)).startsWith(inicio));
  const resto = achadas.filter((opcao) => !chaveDeBusca(nome(opcao)).startsWith(inicio));
  return [...primeiro, ...resto].slice(0, limite);
}

export function acharPeloNome<T>(opcoes: readonly T[] | undefined, texto: string, nome: (opcao: T) => string): T | null {
  const alvo = chaveDeBusca(texto);
  if (alvo === "") return null;
  return opcoes?.find((opcao) => chaveDeBusca(nome(opcao)) === alvo) ?? null;
}

export interface OpcaoDeEstado {
  uf: string;
  nome: string;
}

export function filtrarEstados(estados: readonly OpcaoDeEstado[], busca: string): OpcaoDeEstado[] {
  const sigla = chaveDeBusca(busca);
  if (sigla === "") return [...estados];
  const pelaSigla = estados.filter((estado) => estado.uf.toLowerCase() === sigla);
  const peloNome = estados.filter((estado) => !pelaSigla.includes(estado) && combina(estado.nome, busca));
  return [...pelaSigla, ...peloNome];
}
