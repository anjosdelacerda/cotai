"use client";

import { useEffect, useRef, useState } from "react";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import CheckCircleRounded from "@mui/icons-material/CheckCircleRounded";
import CampoDinheiro from "@/components/CampoDinheiro";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { formatarPercentual, formatarPrecoAdicional } from "../formatos";
import type { PlanoNoRetrato, RetratoOk } from "../types";

const SERVICOS_VISIVEIS = 6;
const ESPERA_DA_ADESAO_MS = 450;

export interface InteracaoDoPlano {
  aoEscolher: () => void;
  aoDesmarcar: () => void;
  aoMarcarAdicional: (adicional: string, marcado: boolean) => void;
  /** O que a pessoa marcou (vale mais que o último cálculo, que pode estar chegando). */
  escolhido: boolean;
  adicionaisMarcados: string[];
  /** null = a de tabela. */
  adesaoCombinada: number | null;
  aoMudarAdesao: (centavos: number | null) => void;
  desativado: boolean;
}

interface CartaoPlanoProps {
  plano: PlanoNoRetrato;
  participacao: RetratoOk["participacao"];
  /** Sem interação, o cartão só mostra (cotação gravada). */
  interacao?: InteracaoDoPlano;
}

function Linha({ rotulo, valor, forte }: { rotulo: string; valor: string; forte?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <Typography variant="body2" color="text.secondary">
        {rotulo}
      </Typography>
      <Typography variant="body2" className={`shrink-0 whitespace-nowrap ${forte ? "font-bold" : "font-medium"}`}>
        {valor}
      </Typography>
    </div>
  );
}

/** Adesão combinada: espera a pessoa parar de digitar antes de recalcular. */
function CampoAdesao({ plano, interacao }: { plano: PlanoNoRetrato; interacao: InteracaoDoPlano }) {
  const [rascunho, setRascunho] = useState<number | null>(interacao.adesaoCombinada);
  const confirmado = useRef(interacao.adesaoCombinada);
  const { aoMudarAdesao } = interacao;

  useEffect(() => {
    if (rascunho === confirmado.current) return;
    const espera = setTimeout(() => {
      confirmado.current = rascunho;
      aoMudarAdesao(rascunho);
    }, ESPERA_DA_ADESAO_MS);
    return () => clearTimeout(espera);
  }, [rascunho, aoMudarAdesao]);

  const voltarParaTabela = () => {
    setRascunho(null);
    confirmado.current = null;
    aoMudarAdesao(null);
  };

  return (
    <div className="flex flex-col gap-1">
      <CampoDinheiro
        label="Adesão combinada"
        size="small"
        valor={rascunho}
        aoMudar={setRascunho}
        placeholder={formatarReais(plano.adesao_original_centavos)}
        helperText={`De tabela: ${formatarReais(plano.adesao_original_centavos)}. Apagar volta para a de tabela.`}
        disabled={interacao.desativado}
      />
      {rascunho !== null && (
        <Button size="small" className="self-start" onClick={voltarParaTabela} disabled={interacao.desativado}>
          Voltar para a de tabela
        </Button>
      )}
    </div>
  );
}

/** Rótulo do adicional com o preço à direita, sem quebrar. */
function RotuloAdicional({ nome, precoCentavos }: { nome: string; precoCentavos: number }) {
  return (
    <span className="flex w-full items-baseline justify-between gap-3">
      <Typography variant="body2" component="span" className="min-w-0">
        {nome}
      </Typography>
      <Typography variant="body2" component="span" className="shrink-0 whitespace-nowrap font-bold">
        {formatarPrecoAdicional(precoCentavos)}
      </Typography>
    </span>
  );
}

/**
 * Na tela da negociação: todos os adicionais, para marcar.
 * Na cotação gravada: só os marcados (o retrato guarda todos; aqui só se escolhe o que mostrar).
 */
function Adicionais({ plano, interacao }: { plano: PlanoNoRetrato; interacao?: InteracaoDoPlano }) {
  if (plano.adicionais.length === 0 && interacao) return null;
  const marcados = plano.adicionais.filter((adicional) => adicional.marcado);

  return (
    <div className="flex flex-col gap-1">
      <Typography variant="subtitle2" component="h4">
        Adicionais
      </Typography>
      {interacao ? (
        plano.adicionais.map((adicional) => (
          <FormControlLabel
            key={adicional.id}
            className="mr-0 w-full"
            disableTypography
            control={
              <Checkbox
                checked={interacao.adicionaisMarcados.includes(adicional.id)}
                onChange={(e) => interacao.aoMarcarAdicional(adicional.id, e.target.checked)}
                disabled={interacao.desativado}
              />
            }
            label={<RotuloAdicional nome={adicional.nome} precoCentavos={adicional.preco_centavos} />}
          />
        ))
      ) : marcados.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Nenhum adicional
        </Typography>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {marcados.map((adicional) => (
            <li key={adicional.id}>
              <RotuloAdicional nome={adicional.nome} precoCentavos={adicional.preco_centavos} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function CartaoPlano({ plano, participacao, interacao }: CartaoPlanoProps) {
  const [todosServicos, setTodosServicos] = useState(false);
  const servicos = todosServicos ? plano.servicos : plano.servicos.slice(0, SERVICOS_VISIVEIS);
  const temAjuste = plano.adicionais_centavos > 0 || plano.cupom_pct !== null;
  const escolhido = interacao ? interacao.escolhido : plano.escolhido;
  const idTitulo = `plano-${plano.id}`;

  return (
    <Paper
      component="article"
      aria-labelledby={idTitulo}
      variant="outlined"
      className={`flex flex-col gap-4 p-4 sm:p-5 ${escolhido ? "border-2 border-primary" : ""}`}
    >
      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Typography id={idTitulo} variant="h6" component="h3" className="font-bold">
            {plano.nome}
          </Typography>
          {escolhido && (
            <Chip color="primary" size="small" icon={<CheckCircleRounded />} label="Plano escolhido" />
          )}
        </div>
        {plano.descricao && (
          <Typography variant="body2" color="text.secondary">
            {plano.descricao}
          </Typography>
        )}
      </header>

      <div>
        <Typography variant="h4" component="p" className="font-bold text-primary">
          {formatarReais(plano.mensalidade_final_centavos)}
          <Typography component="span" variant="body2" color="text.secondary">
            {" "}
            /mês
          </Typography>
        </Typography>
        {temAjuste && (
          <div className="mt-2 flex flex-col gap-0.5">
            <Linha rotulo="Mensalidade de tabela" valor={formatarReais(plano.mensalidade_original_centavos)} />
            {plano.adicionais_centavos > 0 && (
              <Linha rotulo="Adicionais" valor={`+ ${formatarReais(plano.adicionais_centavos)}`} />
            )}
            {plano.cupom_pct !== null && (
              <Linha rotulo={`Cupom de ${plano.cupom_pct}%`} valor={`− ${formatarReais(plano.desconto_centavos)}`} />
            )}
          </div>
        )}
        <Typography variant="caption" color="text.secondary" component="p" className="mt-1">
          A mensalidade vem da tabela e não pode ser editada.
        </Typography>
      </div>

      <div className="flex flex-col gap-1">
        <Linha
          rotulo="Adesão"
          valor={formatarReais(plano.adesao_final_centavos)}
          forte
        />
        {plano.adesao_final_centavos !== plano.adesao_original_centavos && (
          <Linha rotulo="Adesão de tabela" valor={formatarReais(plano.adesao_original_centavos)} />
        )}
        <Linha
          rotulo="Participação"
          valor={
            participacao.tipo === "percentual" && participacao.bps !== null
              ? `${formatarReais(participacao.valor_centavos)} (${formatarPercentual(participacao.bps)} da FIPE)`
              : formatarReais(participacao.valor_centavos)
          }
        />
      </div>

      {interacao && (
        <div>
          {escolhido ? (
            <Button variant="outlined" fullWidth onClick={interacao.aoDesmarcar} disabled={interacao.desativado}>
              Desmarcar plano
            </Button>
          ) : (
            <Button variant="contained" fullWidth onClick={interacao.aoEscolher} disabled={interacao.desativado}>
              Escolher este plano
            </Button>
          )}
        </div>
      )}

      <Adicionais plano={plano} interacao={interacao} />

      {interacao && <CampoAdesao plano={plano} interacao={interacao} />}

      <Divider />

      <div className="flex flex-col gap-2">
        <Typography variant="subtitle2" component="h4">
          Serviços ({plano.servicos.length})
        </Typography>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
          {servicos.map((servico) => (
            <li key={servico}>
              <Typography variant="body2">{servico}</Typography>
            </li>
          ))}
        </ul>
        {plano.servicos.length > SERVICOS_VISIVEIS && (
          <Button size="small" className="self-start" onClick={() => setTodosServicos((t) => !t)} aria-expanded={todosServicos}>
            {todosServicos ? "Mostrar menos" : `Ver todos os ${plano.servicos.length} serviços`}
          </Button>
        )}
      </div>
    </Paper>
  );
}
