"use client";

import { useState } from "react";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormLabel from "@mui/material/FormLabel";
import Radio from "@mui/material/Radio";
import RadioGroup from "@mui/material/RadioGroup";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import CampoDinheiro from "@/components/CampoDinheiro";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import { errosPorCampo, esquemaFaixa } from "../esquemas";
import { useAlterarFaixa } from "../hooks/useCadastro";
import { bpsDoTexto, faixaSemPlanos, textoDoBps } from "../precos";
import type { DadosDaFaixa, FaixaDetalhada, PlanoDaTabela } from "../types";
import ConfirmarAcao from "./ConfirmarAcao";
import JanelaDoFormulario from "./JanelaDoFormulario";

type TipoDeParticipacao = DadosDaFaixa["participacao"]["tipo"];

interface JanelaDaFaixaProps {
  faixa: FaixaDetalhada;
  planos: PlanoDaTabela[];
  nomeDaRegional: string;
  adesaoPadrao: number;
  aoFechar: () => void;
  aoSalvar: () => void;
}

export const textoDosLimites = (faixa: FaixaDetalhada) =>
  `${formatarReais(faixa.fipe_de_centavos)} a ${formatarReais(faixa.fipe_ate_centavos)}`;

const PERCENTUAL_INVALIDO = "Use um número de 0 a 100, com até duas casas, como 7 ou 7,5.";

function mensalidadesIniciais(faixa: FaixaDetalhada, planos: PlanoDaTabela[]): Record<string, number | null> {
  return Object.fromEntries(planos.map((plano) => [plano.id, faixa.mensalidades[plano.id] ?? null]));
}

interface CampoDaMensalidadeProps {
  plano: PlanoDaTabela;
  valor: number | null;
  nomeDaRegional: string;
  aoMudar: (centavos: number | null) => void;
}

function CampoDaMensalidade({ plano, valor, nomeDaRegional, aoMudar }: CampoDaMensalidadeProps) {
  const foraDaRegional = valor !== null && !plano.atende_a_regional;
  return (
    <CampoDinheiro
      label={`Mensalidade do ${plano.nome}`}
      valor={valor}
      aoMudar={aoMudar}
      color={foraDaRegional ? "warning" : undefined}
      focused={foraDaRegional || undefined}
      helperText={
        foraDaRegional
          ? `Este plano não atende ${nomeDaRegional}, então não aparece na cotação.`
          : valor === null
            ? "Vazio: não oferecido nesta faixa."
            : undefined
      }
    />
  );
}

export default function JanelaDaFaixa({ faixa, planos, nomeDaRegional, adesaoPadrao, aoFechar, aoSalvar }: JanelaDaFaixaProps) {
  const alterar = useAlterarFaixa();
  const [mensalidades, setMensalidades] = useState(() => mensalidadesIniciais(faixa, planos));
  const [adesao, setAdesao] = useState(faixa.adesao_centavos);
  const [tipo, setTipo] = useState<TipoDeParticipacao>(faixa.participacao.tipo);
  const [fixa, setFixa] = useState<number | null>(faixa.participacao.tipo === "fixa" ? faixa.participacao.centavos : null);
  const [percentual, setPercentual] = useState(faixa.participacao.tipo === "percentual" ? textoDoBps(faixa.participacao.bps) : "");
  const [rastreador, setRastreador] = useState(faixa.cobra_rastreador);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [pedirConfirmacao, setPedirConfirmacao] = useState(false);

  const montarDados = (confirmado: boolean) => ({
    mensalidades,
    adesao_centavos: adesao,
    participacao:
      tipo === "fixa"
        ? { tipo: "fixa" as const, centavos: fixa ?? Number.NaN }
        : { tipo: "percentual" as const, bps: bpsDoTexto(percentual) ?? Number.NaN },
    cobra_rastreador: rastreador,
    confirmado,
  });

  const enviar = (confirmado: boolean) => {
    const lido = esquemaFaixa.safeParse(montarDados(confirmado));
    const encontrados = errosPorCampo(lido);
    if (tipo === "percentual" && bpsDoTexto(percentual) === null) encontrados.participacao = PERCENTUAL_INVALIDO;
    setErros(encontrados);
    if (!lido.success) return;
    if (!confirmado && faixaSemPlanos(mensalidades)) {
      setPedirConfirmacao(true);
      return;
    }
    alterar.mutate(
      { id: faixa.id, dados: lido.data },
      {
        onSuccess: aoSalvar,
        onError: (erro) => {
          if (erro.codigo === "faixa_sem_planos") setPedirConfirmacao(true);
        },
      },
    );
  };

  const erroGeral = alterar.error && alterar.error.codigo !== "faixa_sem_planos" ? alterar.error.mensagem : (erros.mensalidades ?? null);

  return (
    <>
      <JanelaDoFormulario
        titulo={`Faixa de ${textoDosLimites(faixa)}`}
        salvando={alterar.isPending}
        erro={erroGeral}
        aoFechar={aoFechar}
        aoSalvar={() => enviar(false)}
      >
        <Typography variant="body2" color="text.secondary">
          Os limites da faixa não mudam por aqui.
        </Typography>

        <fieldset className="m-0 flex flex-col gap-3 border-0 p-0">
          <FormLabel component="legend" className="mb-2">
            Mensalidade por plano
          </FormLabel>
          {planos.length === 0 ? (
            <Typography variant="body2" color="text.secondary">
              Nenhum plano deste tipo de veículo.
            </Typography>
          ) : (
            planos.map((plano) => (
              <CampoDaMensalidade
                key={plano.id}
                plano={plano}
                valor={mensalidades[plano.id] ?? null}
                nomeDaRegional={nomeDaRegional}
                aoMudar={(centavos) => setMensalidades({ ...mensalidades, [plano.id]: centavos })}
              />
            ))
          )}
          <Typography variant="caption" color="text.secondary">
            Vazio quer dizer que o plano não é oferecido nesta faixa. R$ 0,00 é um preço de zero reais.
          </Typography>
        </fieldset>

        <CampoDinheiro
          label="Adesão da faixa"
          valor={adesao}
          aoMudar={setAdesao}
          error={Boolean(erros.adesao_centavos)}
          helperText={erros.adesao_centavos ?? (adesao === null ? `Vazia: usa a adesão padrão da tabela, ${formatarReais(adesaoPadrao)}.` : undefined)}
        />

        <FormControl error={Boolean(erros.participacao)}>
          <FormLabel id="tipo-da-participacao">Participação</FormLabel>
          <RadioGroup
            row
            aria-labelledby="tipo-da-participacao"
            value={tipo}
            onChange={(evento) => setTipo(evento.target.value === "percentual" ? "percentual" : "fixa")}
          >
            <FormControlLabel value="fixa" control={<Radio />} label="Fixa em reais" />
            <FormControlLabel value="percentual" control={<Radio />} label="Percentual da FIPE" />
          </RadioGroup>
        </FormControl>
        {tipo === "fixa" ? (
          <CampoDinheiro
            label="Participação fixa"
            valor={fixa}
            aoMudar={setFixa}
            error={Boolean(erros.participacao)}
            helperText={erros.participacao}
          />
        ) : (
          <TextField
            label="Participação em %"
            value={percentual}
            onChange={(evento) => setPercentual(evento.target.value)}
            error={Boolean(erros.participacao)}
            helperText={erros.participacao ?? "Como 7 ou 7,5."}
            slotProps={{ htmlInput: { inputMode: "decimal", autoComplete: "off" } }}
          />
        )}

        <FormControlLabel
          control={<Switch checked={rastreador} onChange={(evento) => setRastreador(evento.target.checked)} />}
          label="Exige rastreador"
        />
      </JanelaDoFormulario>

      {pedirConfirmacao && (
        <ConfirmarAcao
          titulo="Salvar a faixa sem nenhum plano?"
          rotuloDoConfirmar="Salvar mesmo assim"
          perigoso
          ocupado={alterar.isPending}
          aoConfirmar={() => {
            setPedirConfirmacao(false);
            enviar(true);
          }}
          aoCancelar={() => setPedirConfirmacao(false)}
        >
          Nenhum plano tem mensalidade nesta faixa. Um veículo que cair nela vai dar erro ao cotar (R13).
        </ConfirmarAcao>
      )}
    </>
  );
}
