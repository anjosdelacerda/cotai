"use client";

import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CampoDinheiro from "@/components/CampoDinheiro";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { mover, type AdicionalEmEdicao, type ComposicaoEmEdicao, type ServicoEmEdicao } from "../precos";
import type { Adicional, Servico } from "../types";
import BotoesDeOrdem from "./BotoesDeOrdem";
import IncluirDaLista from "./IncluirDaLista";

interface EditorDaComposicaoProps {
  composicao: ComposicaoEmEdicao;
  aoMudar: (composicao: ComposicaoEmEdicao) => void;
  servicos: Servico[];
  adicionais: Adicional[];
}

function trocar<T>(lista: T[], indice: number, item: T): T[] {
  return lista.map((atual, i) => (i === indice ? item : atual));
}

function semOItem<T>(lista: T[], indice: number): T[] {
  return lista.filter((_, i) => i !== indice);
}

interface SecaoServicosProps {
  itens: ServicoEmEdicao[];
  aoMudar: (itens: ServicoEmEdicao[]) => void;
  servicos: Servico[];
}

function SecaoServicos({ itens, aoMudar, servicos }: SecaoServicosProps) {
  const nomeDoServico = (id: string) => servicos.find((s) => s.id === id)?.nome ?? id;
  const disponiveis = servicos.filter((s) => !itens.some((item) => item.servico_id === s.id));

  return (
    <section className="flex flex-col gap-3" aria-labelledby="titulo-servicos">
      <div className="flex flex-col gap-1">
        <Typography id="titulo-servicos" variant="subtitle1" component="h3" className="font-bold">
          Serviços
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Aparecem na cotação nesta ordem.
        </Typography>
      </div>
      {itens.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Nenhum serviço nesta regional.
        </Typography>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {itens.map((item, indice) => (
            <li key={item.servico_id}>
              <Paper variant="outlined" className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
                <Typography variant="body2" className="min-w-0 sm:w-56 sm:shrink-0">
                  {indice + 1}. {nomeDoServico(item.servico_id)}
                </Typography>
                <TextField
                  size="small"
                  label="Detalhe (opcional)"
                  value={item.detalhe}
                  onChange={(evento) => aoMudar(trocar(itens, indice, { ...item, detalhe: evento.target.value }))}
                  className="min-w-0 flex-1"
                />
                <BotoesDeOrdem
                  nome={nomeDoServico(item.servico_id)}
                  primeiro={indice === 0}
                  ultimo={indice === itens.length - 1}
                  aoSubir={() => aoMudar(mover(itens, indice, -1))}
                  aoDescer={() => aoMudar(mover(itens, indice, 1))}
                  aoRemover={() => aoMudar(semOItem(itens, indice))}
                />
              </Paper>
            </li>
          ))}
        </ol>
      )}
      <IncluirDaLista
        rotulo="Serviço para incluir"
        opcoes={disponiveis}
        vazio="Todos os serviços já estão incluídos."
        aoIncluir={(id) => aoMudar([...itens, { servico_id: id, detalhe: "" }])}
      />
    </section>
  );
}

interface SecaoAdicionaisProps {
  itens: AdicionalEmEdicao[];
  aoMudar: (itens: AdicionalEmEdicao[]) => void;
  adicionais: Adicional[];
}

function SecaoAdicionais({ itens, aoMudar, adicionais }: SecaoAdicionaisProps) {
  const doCadastro = (id: string) => adicionais.find((a) => a.id === id);
  const disponiveis = adicionais.filter((a) => !itens.some((item) => item.adicional_id === a.id));

  return (
    <section className="flex flex-col gap-3" aria-labelledby="titulo-adicionais">
      <div className="flex flex-col gap-1">
        <Typography id="titulo-adicionais" variant="subtitle1" component="h3" className="font-bold">
          Adicionais oferecidos
        </Typography>
        <Typography variant="body2" color="text.secondary">
          O preço vale só nesta regional. Ao incluir, vem o preço do cadastro.
        </Typography>
      </div>
      {itens.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Nenhum adicional oferecido nesta regional.
        </Typography>
      ) : (
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {itens.map((item, indice) => {
            const cadastro = doCadastro(item.adicional_id);
            const nome = cadastro?.nome ?? item.adicional_id;
            const diferente = cadastro !== undefined && item.preco_centavos !== null && item.preco_centavos !== cadastro.preco_centavos;
            return (
              <li key={item.adicional_id}>
                <Paper variant="outlined" className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
                  <Typography variant="body2" className="min-w-0 sm:w-56 sm:shrink-0">
                    {indice + 1}. {nome}
                  </Typography>
                  <CampoDinheiro
                    size="small"
                    label="Preço nesta regional"
                    valor={item.preco_centavos}
                    aoMudar={(centavos) => aoMudar(trocar(itens, indice, { ...item, preco_centavos: centavos }))}
                    error={item.preco_centavos === null}
                    helperText={
                      item.preco_centavos === null
                        ? "Informe o preço."
                        : diferente
                          ? `No cadastro: ${formatarReais(cadastro.preco_centavos)}`
                          : undefined
                    }
                    className="min-w-0 flex-1"
                  />
                  <BotoesDeOrdem
                    nome={nome}
                    primeiro={indice === 0}
                    ultimo={indice === itens.length - 1}
                    aoSubir={() => aoMudar(mover(itens, indice, -1))}
                    aoDescer={() => aoMudar(mover(itens, indice, 1))}
                    aoRemover={() => aoMudar(semOItem(itens, indice))}
                  />
                </Paper>
              </li>
            );
          })}
        </ol>
      )}
      <IncluirDaLista
        rotulo="Adicional para incluir"
        opcoes={disponiveis}
        vazio="Todos os adicionais já estão oferecidos."
        aoIncluir={(id) => aoMudar([...itens, { adicional_id: id, preco_centavos: doCadastro(id)?.preco_centavos ?? null }])}
      />
    </section>
  );
}

export default function EditorDaComposicao({ composicao, aoMudar, servicos, adicionais }: EditorDaComposicaoProps) {
  return (
    <div className="flex flex-col gap-6">
      <SecaoServicos itens={composicao.servicos} aoMudar={(itens) => aoMudar({ ...composicao, servicos: itens })} servicos={servicos} />
      <SecaoAdicionais
        itens={composicao.adicionais}
        aoMudar={(itens) => aoMudar({ ...composicao, adicionais: itens })}
        adicionais={adicionais}
      />
    </div>
  );
}
