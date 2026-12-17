"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import BarraGerar, { type ResumoDoPlano } from "@/features/cotacoes/components/BarraGerar";
import AvisosDeMovimento from "@/features/funil/components/AvisosDeMovimento";
import MoverPara from "@/features/funil/components/MoverPara";
import { useMovimentoDeEtapa } from "@/features/funil/hooks/useMovimentoDeEtapa";
import PainelPlanos, { type AtualizarAjustes } from "@/features/cotacoes/components/PainelPlanos";
import { useCalculo, useGerarCotacao } from "@/features/cotacoes/hooks/useCotacao";
import { marcarComoRecemGerada } from "@/features/cotacoes/recemGerada";
import { AJUSTES_INICIAIS, type AjustesCotacao, type PedidoCalculo } from "@/features/cotacoes/types";
import { useNegociacao } from "../hooks/useNegociacao";
import { ROTULO_DA_ETAPA } from "../types";
import EditarNegociacao from "./EditarNegociacao";
import { Carregando, Falha } from "./EstadoDeCarregamento";
import ListaCotacoes from "./ListaCotacoes";
import ResumoNegociacao from "./ResumoNegociacao";

interface TelaNegociacaoProps {
  id: string;
}

export const AVISO_SEM_PLANO = "Nenhum plano escolhido: o cliente vai decidir pela proposta.";

export default function TelaNegociacao({ id }: TelaNegociacaoProps) {
  const router = useRouter();
  const negociacao = useNegociacao(id);
  const gerar = useGerarCotacao();
  const movimento = useMovimentoDeEtapa();
  const [ajustes, setAjustes] = useState<AjustesCotacao>(AJUSTES_INICIAIS);
  const [editando, setEditando] = useState(false);

  const dados = negociacao.data;
  const pedido = useMemo<PedidoCalculo | null>(
    () =>
      dados
        ? {
            base: dados.base.id,
            uf: dados.veiculo.uf,
            tipo: dados.veiculo.tipo,
            marca: dados.veiculo.marca,
            modelo: dados.veiculo.modelo,
            ano_modelo: dados.veiculo.ano_modelo,
            valor_fipe_centavos: dados.veiculo.valor_fipe_centavos,
            ...ajustes,
          }
        : null,
    [dados, ajustes],
  );
  const calculo = useCalculo(pedido);
  const mudarAjustes = useCallback<AtualizarAjustes>((atualizar) => setAjustes(atualizar), []);

  if (negociacao.isPending) return <Carregando texto="Carregando a negociação..." />;
  if (negociacao.isError) {
    return (
      <div className="flex flex-col gap-3">
        <Falha
          mensagem={negociacao.error.mensagem}
          aoTentarDeNovo={negociacao.error.status === 404 ? undefined : () => negociacao.refetch()}
        />
        <Button component={Link} href="/negociacoes/nova" variant="outlined" className="self-start">
          Nova negociação
        </Button>
      </div>
    );
  }

  const resultado = calculo.data;
  const calculando = calculo.isFetching;
  const podeGerar =
    !calculando && !calculo.isError && (resultado?.status === "ok" || resultado?.status === "fora_da_tabela");
  const aviso = resultado?.status === "ok" && ajustes.plano === null ? AVISO_SEM_PLANO : null;
  const planoEscolhido =
    resultado?.status === "ok" ? resultado.planos.find((plano) => plano.plano === ajustes.plano) : undefined;
  const resumo: ResumoDoPlano | null = planoEscolhido
    ? {
        nome: planoEscolhido.nome,
        mensalidadeCentavos: planoEscolhido.mensalidade_final_centavos,
        adesaoCentavos: planoEscolhido.adesao_final_centavos,
      }
    : null;

  const gerarCotacao = () => {
    if (!podeGerar || gerar.isPending || gerar.isSuccess) return;
    gerar.mutate(
      { negociacao_id: id, ...ajustes },
      {
        onSuccess: (criada) => {
          marcarComoRecemGerada(criada.id);
          router.push(`/cotacoes/${criada.id}`);
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-6">
      <ResumoNegociacao
        negociacao={negociacao.data}
        aoEditar={() => setEditando(true)}
        etapa={
          <div className="flex flex-col items-start gap-1 sm:items-end">
            <Typography variant="caption" color="text.secondary">
              Etapa no funil
            </Typography>
            <MoverPara
              etapaAtual={negociacao.data.etapa}
              rotulo={ROTULO_DA_ETAPA[negociacao.data.etapa]}
              descricao="mudar a etapa"
              desativado={movimento.movendoId === id}
              aoEscolher={(destino) =>
                movimento.pedir(
                  {
                    id,
                    etapa: negociacao.data.etapa,
                    tem_cotacao_com_planos: negociacao.data.cotacoes.some((c) => c.status === "ok"),
                  },
                  destino,
                )
              }
            />
          </div>
        }
      />

      <section aria-labelledby="titulo-planos" className="flex flex-col gap-3">
        <Typography id="titulo-planos" variant="subtitle1" component="h2" className="font-bold">
          Planos
        </Typography>
        <PainelPlanos
          resultado={resultado}
          calculando={calculando}
          erro={calculo.error}
          aoTentarDeNovo={() => calculo.refetch()}
          ajustes={ajustes}
          aoMudarAjustes={mudarAjustes}
        />
      </section>

      <ListaCotacoes cotacoes={negociacao.data.cotacoes} />

      {/* Por último: a barra fica fixa embaixo e reserva o próprio espaço no fim da página. */}
      <BarraGerar
        aoGerar={gerarCotacao}
        bloqueado={!podeGerar || gerar.isSuccess}
        gerando={gerar.isPending || gerar.isSuccess}
        resumo={resumo}
        aviso={aviso}
        erro={gerar.isError ? gerar.error.mensagem : null}
      />

      {/* No topo: embaixo fica a barra do "Gerar cotação". */}
      <AvisosDeMovimento movimento={movimento} posicao="topo" />

      {editando && (
        <EditarNegociacao
          negociacao={negociacao.data}
          aoFechar={() => setEditando(false)}
          aoSalvar={() => {
            setEditando(false);
            // Outro veículo: os ajustes anteriores podem não valer mais.
            setAjustes(AJUSTES_INICIAIS);
          }}
        />
      )}
    </div>
  );
}
