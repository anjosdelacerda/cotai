/*
 * Comparação usada pelos testes e pelo script banco:conferir.
 * divergencias segue a regra do toMatchObject: todo campo do esperado tem que estar igual no
 * resultado; listas têm que ter o mesmo tamanho; campos a mais no resultado não importam.
 */

const ehObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

const mostrar = (valor: unknown): string => JSON.stringify(valor) ?? String(valor);

export function divergencias(atual: unknown, esperado: unknown, caminho = "resultado"): string[] {
  if (Array.isArray(esperado)) {
    if (!Array.isArray(atual)) return [`${caminho}: esperado lista, veio ${mostrar(atual)}`];
    if (atual.length !== esperado.length) {
      return [`${caminho}: esperado ${esperado.length} itens, vieram ${atual.length}`];
    }
    return esperado.flatMap((item, i) => divergencias(atual[i], item, `${caminho}[${i}]`));
  }

  if (ehObjeto(esperado)) {
    if (!ehObjeto(atual)) return [`${caminho}: esperado objeto, veio ${mostrar(atual)}`];
    return Object.entries(esperado).flatMap(([campo, valor]) =>
      divergencias(atual[campo], valor, `${caminho}.${campo}`),
    );
  }

  return Object.is(atual, esperado)
    ? []
    : [`${caminho}: esperado ${mostrar(esperado)}, veio ${mostrar(atual)}`];
}

/** Igualdade completa: os dois lados com exatamente os mesmos campos e valores. */
export function diferencasCompletas(atual: unknown, esperado: unknown, caminho = "resultado"): string[] {
  if (Array.isArray(esperado) || ehObjeto(esperado)) {
    const faltando = divergencias(atual, esperado, caminho);
    const sobrando = divergencias(esperado, atual, caminho).map((d) => `${d} (do outro lado)`);
    return faltando.length > 0 ? faltando : sobrando;
  }
  return divergencias(atual, esperado, caminho);
}
