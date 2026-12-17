import type { DadosUsuario, ItemComNome, LigacaoDeConflito, MudancaDeConflitos, UfEmOutraRegional } from "./types";

const ID_RESERVA = "item";

export function idDoNome(nome: string): string {
  const id = nome
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return id === "" ? ID_RESERVA : id;
}

export function gerarId(nome: string, existentes: Iterable<string>): string {
  const usados = new Set(existentes);
  const base = idDoNome(nome);
  if (!usados.has(base)) return base;
  for (let sufixo = 2; ; sufixo++) {
    const candidato = `${base}_${sufixo}`;
    if (!usados.has(candidato)) return candidato;
  }
}

export function conflitosDoAdicional(id: string, ligacoes: LigacaoDeConflito[]): string[] {
  const outros = ligacoes.flatMap((l) => {
    if (l.adicional_id === id) return [l.conflita_com_id];
    if (l.conflita_com_id === id) return [l.adicional_id];
    return [];
  });
  return [...new Set(outros)].filter((outro) => outro !== id).sort();
}

export function mudancasDeConflito(
  id: string,
  ligacoes: LigacaoDeConflito[],
  desejados: string[],
): MudancaDeConflitos {
  const queridos = new Set(desejados.filter((outro) => outro !== id));
  const atuais = new Set(conflitosDoAdicional(id, ligacoes));
  const incluir = [...queridos]
    .filter((outro) => !atuais.has(outro))
    .sort()
    .map((outro) => ({ adicional_id: id, conflita_com_id: outro }));
  const remover = ligacoes.filter((l) => {
    if (l.adicional_id === id) return !queridos.has(l.conflita_com_id);
    if (l.conflita_com_id === id) return !queridos.has(l.adicional_id);
    return false;
  });
  return { incluir, remover };
}

export function problemaNaAutoEdicao(euId: string, alvoId: string, dados: Pick<DadosUsuario, "ativo" | "papel">): string | null {
  if (euId !== alvoId) return null;
  if (!dados.ativo) return "Você não pode desativar o seu próprio acesso.";
  if (dados.papel !== "admin") return "Você não pode tirar o seu próprio papel de admin.";
  return null;
}

export function ufsEmOutraRegional(
  regionalId: string | null,
  ufs: string[],
  ocupadas: UfEmOutraRegional[],
): UfEmOutraRegional[] {
  const pedidas = new Set(ufs);
  return ocupadas.filter((o) => pedidas.has(o.uf) && o.regional_id !== regionalId);
}

export function textoParaBusca(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();
}

export function combinaComBusca(campos: (string | null | undefined)[], busca: string): boolean {
  const palavras = textoParaBusca(busca).split(/\s+/).filter(Boolean);
  const alvo = textoParaBusca(campos.filter(Boolean).join(" "));
  return palavras.every((palavra) => alvo.includes(palavra));
}

export function listarComE(itens: string[]): string {
  if (itens.length <= 1) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

export function nomeParaComparar(nome: string): string {
  return textoParaBusca(nome).trim().replace(/\s+/g, " ");
}

export function nomeRepetido(nome: string, existentes: ItemComNome[], ignorarId: string | null = null): boolean {
  const alvo = nomeParaComparar(nome);
  return existentes.some((item) => item.id !== ignorarId && nomeParaComparar(item.nome) === alvo);
}
