/* Apoio dos testes: lê docs/teste/dados.json como está. Só os testes usam este arquivo. */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { Catalogo, EntradaCotacao } from "../tipos";

export interface CasoDeConferencia {
  id: string;
  titulo: string;
  regras: string[];
  entrada: EntradaCotacao;
  esperado: Record<string, unknown>;
}

interface DadosJson extends Catalogo {
  casos_de_conferencia: { como_ler: string; casos: CasoDeConferencia[] };
}

export const dados: DadosJson = JSON.parse(
  readFileSync(resolve(process.cwd(), "docs/teste/dados.json"), "utf8"),
);

export const catalogoReal: Catalogo = dados;
