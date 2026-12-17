"use client";

import { formatarData } from "@/features/cotacoes/formatos";
import { ROTULO_DA_SITUACAO, type TabelaDaLista } from "../types";
import SituacaoDaTabela from "./SituacaoDaTabela";
import TelaDeCadastro from "./TelaDeCadastro";

export const enderecoDaTabela = (id: string) => `/configuracao/tabelas-de-precos/${encodeURIComponent(id)}`;

export function textoDaVigencia(tabela: Pick<TabelaDaLista, "vigente_de" | "vigente_ate">): string {
  return tabela.vigente_ate === null
    ? `Desde ${formatarData(tabela.vigente_de)}, sem fim`
    : `${formatarData(tabela.vigente_de)} a ${formatarData(tabela.vigente_ate)}`;
}

export default function TelaTabelas() {
  return (
    <TelaDeCadastro<TabelaDaLista>
      recurso="tabelas"
      textos={{ carregando: "Carregando as tabelas...", vazio: "Nenhuma tabela de preços cadastrada.", busca: "Nome, regional ou situação" }}
      colunas={[
        { rotulo: "Nome", valor: (t) => t.nome },
        { rotulo: "Regional", valor: (t) => t.regional.nome },
        { rotulo: "Vigência", valor: textoDaVigencia, naoQuebra: true },
        { rotulo: "Situação hoje", valor: (t) => <SituacaoDaTabela situacao={t.situacao} />, naoQuebra: true },
      ]}
      camposDaBusca={(t) => [t.regional.nome, ROTULO_DA_SITUACAO[t.situacao]]}
      nomeDoItem={(t) => t.nome}
      podeExcluir={false}
      enderecoDoItem={(t) => enderecoDaTabela(t.id)}
    />
  );
}
