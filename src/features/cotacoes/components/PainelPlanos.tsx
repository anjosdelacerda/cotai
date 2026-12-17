"use client";

import { useCallback } from "react";
import Alert from "@mui/material/Alert";
import LinearProgress from "@mui/material/LinearProgress";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import { CUPONS_VALIDOS } from "@/domain/cotacao/cotar";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import type { ErroApi } from "@/services/http";
import { useUltimoResultado } from "../hooks/useUltimoResultado";
import { planoParaExibir } from "../retrato";
import type { AjustesCotacao, ResultadoCotacao } from "../types";
import CartaoPlano from "./CartaoPlano";
import ForaDaTabela from "./ForaDaTabela";

export type AtualizarAjustes = (atualizar: (anterior: AjustesCotacao) => AjustesCotacao) => void;

interface PainelPlanosProps {
  resultado: ResultadoCotacao | undefined;
  /** Esperando um cálculo (o primeiro ou um novo, com os valores antigos na tela). */
  calculando: boolean;
  erro: ErroApi | null;
  aoTentarDeNovo: () => void;
  ajustes: AjustesCotacao;
  aoMudarAjustes: AtualizarAjustes;
  /** Simulação: nada é gravado. */
  simulacao?: boolean;
}

const SEM_CUPOM = "sem";

export default function PainelPlanos({
  resultado,
  calculando,
  erro,
  aoTentarDeNovo,
  ajustes,
  aoMudarAjustes,
  simulacao = false,
}: PainelPlanosProps) {
  const ultimoBom = useUltimoResultado(resultado);

  const escolher = useCallback((plano: string | null) => aoMudarAjustes((a) => ({ ...a, plano })), [aoMudarAjustes]);

  const marcarAdicional = useCallback(
    (plano: string, adicional: string, marcado: boolean) =>
      aoMudarAjustes((a) => {
        const atuais = a.adicionais[plano] ?? [];
        const novos = marcado ? [...new Set([...atuais, adicional])] : atuais.filter((id) => id !== adicional);
        return { ...a, adicionais: { ...a.adicionais, [plano]: novos } };
      }),
    [aoMudarAjustes],
  );

  const mudarAdesao = useCallback(
    (plano: string, centavos: number | null) =>
      aoMudarAjustes((a) => {
        const adesoes = { ...a.adesoes };
        // Campo apagado volta para a de tabela; zero é zero.
        if (centavos === null) delete adesoes[plano];
        else adesoes[plano] = centavos;
        return { ...a, adesoes };
      }),
    [aoMudarAjustes],
  );

  if (!ultimoBom) {
    if (resultado?.status === "erro") return <Alert severity="error">{resultado.mensagem}</Alert>;
    if (erro) return <Falha mensagem={erro.mensagem} aoTentarDeNovo={aoTentarDeNovo} />;
    return <Carregando texto="Calculando os planos..." />;
  }

  if (ultimoBom.status === "fora_da_tabela") {
    return (
      <ForaDaTabela motivo={ultimoBom.motivo} mensagem={ultimoBom.mensagem} sugerirRegistrar={!simulacao} />
    );
  }
  if (ultimoBom.status !== "ok") return null;

  return (
    <section aria-label="Planos" aria-busy={calculando} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <Typography variant="body2" color="text.secondary" id="rotulo-cupom">
            Cupom de desconto (vale para todos os planos)
          </Typography>
          <ToggleButtonGroup
            exclusive
            size="small"
            color="primary"
            aria-labelledby="rotulo-cupom"
            value={ajustes.cupom_pct === null ? SEM_CUPOM : String(ajustes.cupom_pct)}
            onChange={(_e, valor: string | null) => {
              if (valor === null) return;
              aoMudarAjustes((a) => ({ ...a, cupom_pct: valor === SEM_CUPOM ? null : Number(valor) }));
            }}
          >
            <ToggleButton value={SEM_CUPOM}>Sem cupom</ToggleButton>
            {CUPONS_VALIDOS.map((pct) => (
              <ToggleButton key={pct} value={String(pct)}>
                {pct}%
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </div>
      </div>

      {ultimoBom.cobra_rastreador && (
        <Alert severity="info">Para este valor de veículo, a proteção exige rastreador instalado.</Alert>
      )}

      {resultado?.status === "erro" && (
        <Alert severity="error" role="alert">
          {resultado.mensagem}
        </Alert>
      )}
      {erro && <Falha mensagem={erro.mensagem} aoTentarDeNovo={aoTentarDeNovo} />}

      <div className="h-1">{calculando && <LinearProgress aria-label="Recalculando" />}</div>

      <div className="grid grid-cols-1 items-stretch gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {ultimoBom.planos.map((plano) => (
          <CartaoPlano
            key={plano.plano}
            plano={planoParaExibir(plano)}
            participacao={ultimoBom.participacao}
            interacao={{
              escolhido: ajustes.plano === plano.plano,
              adicionaisMarcados: ajustes.adicionais[plano.plano] ?? [],
              adesaoCombinada: ajustes.adesoes[plano.plano] ?? null,
              aoEscolher: () => escolher(plano.plano),
              aoDesmarcar: () => escolher(null),
              aoMarcarAdicional: (adicional, marcado) => marcarAdicional(plano.plano, adicional, marcado),
              aoMudarAdesao: (centavos) => mudarAdesao(plano.plano, centavos),
              desativado: false,
            }}
          />
        ))}
      </div>
    </section>
  );
}
