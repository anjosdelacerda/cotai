/*
 * Busca das listas da tela (marca, modelo, estado). Funções puras.
 * Só para achar opções na lista: não é o normalizar do domínio, que decide o cálculo.
 */

/** Sem maiúscula, acento, espaço, traço, ponto e barra: "CLA-200 Urban" → "cla200urban". */
export function chaveDeBusca(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[\s\-./]/g, "");
}

/** As palavras digitadas, cada uma já como chave. */
function palavras(busca: string): string[] {
  return busca
    .split(/\s+/)
    .map(chaveDeBusca)
    .filter((palavra) => palavra !== "");
}

/** Todas as palavras digitadas aparecem no nome, em qualquer ordem. */
export function combina(nome: string, busca: string): boolean {
  const alvo = chaveDeBusca(nome);
  return palavras(busca).every((palavra) => alvo.includes(palavra));
}

/**
 * Opções que combinam com a busca. As que começam pelo que foi digitado vêm primeiro;
 * no resto, a ordem da lista é mantida.
 */
export function filtrarPorNome<T>(opcoes: readonly T[], busca: string, nome: (opcao: T) => string, limite = 80): T[] {
  if (palavras(busca).length === 0) return opcoes.slice(0, limite);
  const inicio = chaveDeBusca(busca);
  const achadas = opcoes.filter((opcao) => combina(nome(opcao), busca));
  const primeiro = achadas.filter((opcao) => chaveDeBusca(nome(opcao)).startsWith(inicio));
  const resto = achadas.filter((opcao) => !chaveDeBusca(nome(opcao)).startsWith(inicio));
  return [...primeiro, ...resto].slice(0, limite);
}

/** A opção cujo nome inteiro é o digitado (vale como escolhida na lista). */
export function acharPeloNome<T>(opcoes: readonly T[] | undefined, texto: string, nome: (opcao: T) => string): T | null {
  const alvo = chaveDeBusca(texto);
  if (alvo === "") return null;
  return opcoes?.find((opcao) => chaveDeBusca(nome(opcao)) === alvo) ?? null;
}

export interface OpcaoDeEstado {
  uf: string;
  nome: string;
}

/** Estados pela sigla ("sp") ou pelo nome ("são p"). A sigla exata vem primeiro, para o Enter escolhê-la. */
export function filtrarEstados(estados: readonly OpcaoDeEstado[], busca: string): OpcaoDeEstado[] {
  const sigla = chaveDeBusca(busca);
  if (sigla === "") return [...estados];
  const pelaSigla = estados.filter((estado) => estado.uf.toLowerCase() === sigla);
  const peloNome = estados.filter((estado) => !pelaSigla.includes(estado) && combina(estado.nome, busca));
  return [...pelaSigla, ...peloNome];
}
