"use client";

import { useState, type DragEvent } from "react";
import Link from "next/link";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import InputAdornment from "@mui/material/InputAdornment";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import SearchRounded from "@mui/icons-material/SearchRounded";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import type { Papel } from "@/features/auth/types";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import { ROTULO_DA_ETAPA, type EtapaFunil } from "@/features/negociacoes/types";
import { agruparPorEtapa, filtrarNegociacoes, vendedoresDaLista } from "../funil";
import { useAgora } from "../hooks/useAgora";
import { useNegociacoesDoFunil } from "../hooks/useFunil";
import { useMovimentoDeEtapa } from "../hooks/useMovimentoDeEtapa";
import { ETAPAS, ETAPAS_FECHADAS, POR_VEZ_NAS_FECHADAS, type NegociacaoNoFunil } from "../types";
import AvisosDeMovimento from "./AvisosDeMovimento";
import CartaoNegociacao from "./CartaoNegociacao";

interface TelaFunilProps {
  papel: Papel;
  /** Aba aberta no celular ao chegar (ex.: o Início manda para Venda). */
  etapaInicial: EtapaFunil;
}

const TODOS = "todos";

type Limites = Partial<Record<EtapaFunil, number>>;

export default function TelaFunil({ papel, etapaInicial }: TelaFunilProps) {
  const tema = useTheme();
  // Colunas a partir do "lg" do MUI (1200px): ali as 5 cabem inteiras ao lado do menu
  // (cada uma com uns 170px, acima do mínimo de min-w-40). Abaixo disso, abas.
  const comColunas = useMediaQuery(tema.breakpoints.up("lg"));
  const negociacoes = useNegociacoesDoFunil();
  const movimento = useMovimentoDeEtapa();
  const agora = useAgora();

  const [busca, setBusca] = useState("");
  const [vendedor, setVendedor] = useState<string>(TODOS);
  const [aba, setAba] = useState<EtapaFunil>(etapaInicial);
  const [limites, setLimites] = useState<Limites>({});
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [colunaAlvo, setColunaAlvo] = useState<EtapaFunil | null>(null);

  if (negociacoes.isPending) return <Carregando texto="Carregando o funil..." />;
  if (negociacoes.isError) {
    return <Falha mensagem={negociacoes.error.mensagem} aoTentarDeNovo={() => negociacoes.refetch()} />;
  }

  const todas = negociacoes.data;
  if (todas.length === 0) {
    return (
      <Paper variant="outlined" className="flex flex-col items-start gap-3 p-5">
        <Typography variant="h6" component="h2" className="font-bold">
          Nenhuma negociação ainda
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Cada cliente com um veículo vira uma negociação. Ela aparece aqui e anda pelas etapas: Novo lead,
          Cotação, Em negociação e, no fim, Venda ou Perdida.
        </Typography>
        <Button component={Link} href="/negociacoes/nova" variant="contained">
          Nova negociação
        </Button>
      </Paper>
    );
  }

  const ehAdmin = papel === "admin";
  const hoje = dataEmSaoPaulo(new Date(agora));
  const filtradas = filtrarNegociacoes(todas, busca, vendedor === TODOS ? null : vendedor);
  const colunas = agruparPorEtapa(filtradas);
  const temFiltro = busca.trim() !== "" || vendedor !== TODOS;

  const limpar = () => {
    setBusca("");
    setVendedor(TODOS);
  };

  const mover = (negociacao: NegociacaoNoFunil, destino: EtapaFunil) => movimento.pedir(negociacao, destino);

  const cartoes = (etapa: EtapaFunil, arrastavel: boolean) => {
    const daEtapa = colunas[etapa];
    const fechada = ETAPAS_FECHADAS.includes(etapa);
    const limite = fechada ? (limites[etapa] ?? POR_VEZ_NAS_FECHADAS) : daEtapa.length;
    const visiveis = daEtapa.slice(0, limite);

    if (daEtapa.length === 0) {
      return (
        <Typography variant="body2" color="text.secondary" className="px-1 py-4 text-center">
          {temFiltro ? "Nada encontrado nesta etapa." : "Nenhuma negociação nesta etapa."}
        </Typography>
      );
    }

    return (
      <>
        {visiveis.map((n) => (
          <CartaoNegociacao
            key={n.id}
            negociacao={n}
            agora={agora}
            hoje={hoje}
            mostrarVendedor={ehAdmin}
            aoMover={(destino) => mover(n, destino)}
            movendo={movimento.movendoId === n.id}
            arrastavel={arrastavel}
            aoComecarArrastar={() => setArrastando(n.id)}
            aoTerminarArrastar={() => {
              setArrastando(null);
              setColunaAlvo(null);
            }}
          />
        ))}
        {daEtapa.length > visiveis.length && (
          <Button
            size="small"
            onClick={() => setLimites((atuais) => ({ ...atuais, [etapa]: limite + POR_VEZ_NAS_FECHADAS }))}
          >
            Ver mais ({daEtapa.length - visiveis.length})
          </Button>
        )}
      </>
    );
  };

  /** Soltar um cartão arrastado numa coluna = "Mover para" aquela etapa. */
  const eventosDeSoltar = (etapa: EtapaFunil) => ({
    onDragOver: (evento: DragEvent<HTMLElement>) => {
      if (arrastando === null) return;
      evento.preventDefault();
      evento.dataTransfer.dropEffect = "move";
      if (colunaAlvo !== etapa) setColunaAlvo(etapa);
    },
    onDragLeave: (evento: DragEvent<HTMLElement>) => {
      if (!evento.currentTarget.contains(evento.relatedTarget as Node | null)) setColunaAlvo(null);
    },
    onDrop: (evento: DragEvent<HTMLElement>) => {
      evento.preventDefault();
      const id = evento.dataTransfer.getData("text/plain");
      const negociacao = todas.find((n) => n.id === id);
      setArrastando(null);
      setColunaAlvo(null);
      if (negociacao) mover(negociacao, etapa);
    },
  });

  return (
    <div data-largura-total className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <TextField
          label="Buscar"
          placeholder="Cliente, veículo ou placa"
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
          className="sm:max-w-sm sm:flex-1"
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchRounded />
                </InputAdornment>
              ),
            },
            htmlInput: { type: "search", autoComplete: "off" },
          }}
        />
        {ehAdmin && (
          <TextField
            select
            label="Vendedor"
            value={vendedor}
            onChange={(evento) => setVendedor(evento.target.value)}
            className="sm:w-64"
          >
            <MenuItem value={TODOS}>Todos os vendedores</MenuItem>
            {vendedoresDaLista(todas).map((v) => (
              <MenuItem key={v.id} value={v.id}>
                {v.nome}
              </MenuItem>
            ))}
          </TextField>
        )}
      </div>

      {filtradas.length === 0 ? (
        <Paper variant="outlined" className="flex flex-col items-start gap-3 p-5">
          <Typography variant="body2">Nenhuma negociação encontrada com essa busca.</Typography>
          <Button variant="outlined" onClick={limpar}>
            Limpar busca
          </Button>
        </Paper>
      ) : comColunas ? (
        // Só o quadro rola para o lado quando as colunas não cabem; a página não.
        <div className="flex gap-2 overflow-x-auto pb-2">
          {ETAPAS.map((etapa) => (
            <section
              key={etapa}
              aria-labelledby={`coluna-${etapa}`}
              className={`flex min-w-40 flex-1 basis-0 flex-col gap-2 rounded-lg border-2 p-1 ${
                colunaAlvo === etapa ? "border-primary bg-fundo" : "border-transparent"
              }`}
              {...eventosDeSoltar(etapa)}
            >
              <div className="flex items-center justify-between gap-2 px-1">
                <Typography id={`coluna-${etapa}`} variant="subtitle2" component="h2" className="font-bold">
                  {ROTULO_DA_ETAPA[etapa]}
                </Typography>
                <Chip size="small" label={colunas[etapa].length} aria-label={`${colunas[etapa].length} negociações`} />
              </div>
              {cartoes(etapa, true)}
            </section>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <Tabs
            value={aba}
            onChange={(_evento, nova: EtapaFunil) => setAba(nova)}
            variant="scrollable"
            scrollButtons="auto"
            allowScrollButtonsMobile
            aria-label="Etapas do funil"
          >
            {ETAPAS.map((etapa) => (
              <Tab
                key={etapa}
                value={etapa}
                label={`${ROTULO_DA_ETAPA[etapa]} (${colunas[etapa].length})`}
                id={`aba-${etapa}`}
                aria-controls="painel-etapa"
              />
            ))}
          </Tabs>
          <section id="painel-etapa" role="tabpanel" aria-labelledby={`aba-${aba}`} className="flex flex-col gap-2">
            {cartoes(aba, false)}
          </section>
        </div>
      )}

      <AvisosDeMovimento movimento={movimento} />
    </div>
  );
}
