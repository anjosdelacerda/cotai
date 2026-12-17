import { readdirSync, readFileSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const RAIZ = resolve(__dirname, "..");
const PASTAS = ["src", "scripts"];
const EXTENSOES_TS = new Set([".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs"]);

function arquivosDe(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = join(pasta, item.name);
    if (item.isDirectory()) return arquivosDe(caminho);
    return EXTENSOES_TS.has(extname(item.name)) || extname(item.name) === ".css" ? [caminho] : [];
  });
}

function tipoDoScript(arquivo: string): ts.ScriptKind {
  return arquivo.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
}

function linhasComComentarioTs(texto: string, arquivo = "arquivo.tsx"): number[] {
  const fonte = ts.createSourceFile(arquivo, texto, ts.ScriptTarget.Latest, true, tipoDoScript(arquivo));
  const inicios = new Set<number>();
  const textosDoJsx: ts.Node[] = [];
  const juntar = (faixas: ts.CommentRange[] | undefined) => faixas?.forEach((faixa) => inicios.add(faixa.pos));
  const visitar = (no: ts.Node) => {
    if (no.kind === ts.SyntaxKind.JsxText) textosDoJsx.push(no);
    juntar(ts.getLeadingCommentRanges(texto, no.pos));
    juntar(ts.getTrailingCommentRanges(texto, no.end));
    no.getChildren(fonte).forEach(visitar);
  };
  visitar(fonte);
  const dentroDoJsx = (pos: number) => textosDoJsx.some((no) => pos >= no.pos && pos < no.end);
  return [...inicios]
    .filter((pos) => !dentroDoJsx(pos))
    .map((pos) => fonte.getLineAndCharacterOfPosition(pos).line + 1).sort((a, b) => a - b);
}

function linhasComComentarioCss(texto: string): number[] {
  return [...texto.matchAll(/\/\*/g)].map((achado) => texto.slice(0, achado.index).split("\n").length);
}

function comentariosDoProjeto(): string[] {
  return PASTAS.flatMap((pasta) => arquivosDe(join(RAIZ, pasta))).flatMap((arquivo) => {
    const texto = readFileSync(arquivo, "utf8");
    const linhas = arquivo.endsWith(".css") ? linhasComComentarioCss(texto) : linhasComComentarioTs(texto, arquivo);
    return linhas.map((linha) => `${relative(RAIZ, arquivo)}:${linha}`);
  });
}

describe("o detector de comentários", () => {
  it("acha comentário de linha, de bloco, no fim da linha e dentro do JSX", () => {
    const texto = [
      "// no topo",
      "const a = 1; // no fim da linha",
      "/* bloco */",
      "const b = <div>{/* no jsx */}</div>;",
      "/** doc */",
      "function c() {}",
    ].join("\n");
    expect(linhasComComentarioTs(texto)).toEqual([1, 2, 3, 4, 5]);
  });

  it("não confunde barras em texto, regex, url e JSX com comentário", () => {
    const texto = [
      'const a = "// não é comentário";',
      "const b = `/* também não ${a} // */`;",
      "const c = /\\/\\/[a-z]*/g;",
      'const d = "https://exemplo.com";',
      "const e = <p>// texto na tela /* também */</p>;",
      "const f = 4 / 2 / 1;",
    ].join("\n");
    expect(linhasComComentarioTs(texto)).toEqual([]);
  });
});

describe("o código não tem comentários", () => {
  it("src e scripts não têm nenhum comentário", () => {
    expect(comentariosDoProjeto()).toEqual([]);
  });
});
