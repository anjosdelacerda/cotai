import type { AjustesCotacao, PlanoNoRetrato, RetratoCotacao, VeiculoParaCalculo } from "./types";

function ufIgual(a: string | null, b: string | null): boolean {
  return (a?.toUpperCase() ?? null) === (b?.toUpperCase() ?? null);
}

export function mesmoVeiculo(retrato: RetratoCotacao, atual: VeiculoParaCalculo): boolean {
  return (
    retrato.base.id === atual.base &&
    ufIgual(retrato.estado.uf, atual.uf) &&
    retrato.veiculo.tipo === atual.tipo &&
    retrato.veiculo.marca === atual.marca &&
    retrato.veiculo.modelo === atual.modelo &&
    retrato.veiculo.ano_modelo === atual.ano_modelo &&
    retrato.veiculo.valor_fipe_centavos === atual.valor_fipe_centavos
  );
}

function adicionaisMarcados(planos: PlanoNoRetrato[]): Record<string, string[]> {
  const marcados: Record<string, string[]> = {};
  for (const plano of planos) {
    const ids = plano.adicionais.filter((a) => a.marcado).map((a) => a.id);
    if (ids.length > 0) marcados[plano.id] = ids;
  }
  return marcados;
}

function adesoesCombinadas(planos: PlanoNoRetrato[]): Record<string, number> {
  const adesoes: Record<string, number> = {};
  for (const plano of planos) {
    if (plano.adesao_final_centavos !== plano.adesao_original_centavos) {
      adesoes[plano.id] = plano.adesao_final_centavos;
    }
  }
  return adesoes;
}

export function ajustesDoRetrato(retrato: RetratoCotacao, atual: VeiculoParaCalculo): AjustesCotacao | null {
  if (retrato.status !== "ok" || !mesmoVeiculo(retrato, atual)) return null;
  return {
    plano: retrato.plano_escolhido?.id ?? null,
    adicionais: adicionaisMarcados(retrato.planos),
    adesoes: adesoesCombinadas(retrato.planos),
    cupom_pct: retrato.cupom_pct,
  };
}
