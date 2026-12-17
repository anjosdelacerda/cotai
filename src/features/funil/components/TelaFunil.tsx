"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Button from "@mui/material/Button";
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
import CabecalhoPagina from "@/components/CabecalhoPagina";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import type { Papel } from "@/features/auth/types";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import { ROTULO_DA_ETAPA, type EtapaFunil } from "@/features/negociacoes/types";
import {
  agruparPorEtapa,
  ehEtapa,
  etapaPadrao,
  filtrarNegociacoes,
  outraEtapaComResultado,
  vendedoresDaLista,
} from "../funil";
import { useAgora } from "../hooks/useAgora";
import { useNegociacoesDoFunil } from "../hooks/useFunil";
import { useMovimentoDeEtapa } from "../hooks/useMovimentoDeEtapa";
import { ETAPAS, ETAPAS_FECHADAS, POR_VEZ_NAS_FECHADAS, type NegociacaoNoFunil } from "../types";
import AvisosDeMovimento from "./AvisosDeMovimento";
import CartaoNegociacao from "./CartaoNegociacao";

interface TelaFunilProps {
  papel: Papel;
}

const TODOS = "todos";
const ID_DO_PAINEL = "painel-da-etapa";
const idDaAba = (etapa: EtapaFunil) => `aba-${etapa}`;

type Limites = Partial<Record<EtapaFunil, number>>;

export default function TelaFunil({ papel }: TelaFunilProps) {
  const tema = useTheme();
  const largo = useMediaQuery(tema.breakpoints.up("md"));
  const router = useRouter();
  const caminho = usePathname();
  const parametros = useSearchParams();
  const negociacoes = useNegociacoesDoFunil();
  const movimento = useMovimentoDeEtapa();
  const agora = useAgora();

  const [busca, setBusca] = useState("");
  const [vendedor, setVendedor] = useState<string>(TODOS);
  const [limites, setLimites] = useState<Limites>({});

  const ehAdmin = papel === "admin";
  const etapaDaUrl = parametros.get("etapa");

  /** A etapa fica na URL (F5 e Voltar mantêm o lugar). replace + scroll:false: não mexe na rolagem nem empilha histórico. */
  const irParaEtapa = (etapa: EtapaFunil) => {
    const novos = new URLSearchParams(parametros.toString());
    novos.set("etapa", etapa);
    router.replace(`${caminho}?${novos.toString()}`, { scroll: false });
  };

  const filtros = (
    <>
      <TextField
        size="small"
        label="Buscar"
        placeholder="Cliente, veículo ou placa"
        value={busca}
        onChange={(evento) => setBusca(evento.target.value)}
        className="w-full sm:w-72"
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
      {ehAdmin && negociacoes.data && (
        <TextField
          select
          size="small"
          label="Vendedor"
          value={vendedor}
          onChange={(evento) => setVendedor(evento.target.value)}
          className="w-full sm:w-56"
        >
          <MenuItem value={TODOS}>Todos os vendedores</MenuItem>
          {vendedoresDaLista(negociacoes.data).map((v) => (
            <MenuItem key={v.id} value={v.id}>
              {v.nome}
            </MenuItem>
          ))}
        </TextField>
      )}
    </>
  );

  const cabecalho = (
    <CabecalhoPagina
      titulo="Funil"
      descricao="Acompanhe cada negociação e mova entre as etapas."
      acoes={negociacoes.data && negociacoes.data.length > 0 ? filtros : undefined}
    />
  );

  if (negociacoes.isPending || negociacoes.isError) {
    return (
      <>
        {cabecalho}
        {negociacoes.isPending ? (
          <Carregando texto="Carregando o funil..." />
        ) : (
          <Falha mensagem={negociacoes.error.mensagem} aoTentarDeNovo={() => negociacoes.refetch()} />
        )}
      </>
    );
  }

  const todas = negociacoes.data;
  if (todas.length === 0) {
    return (
      <>
        {cabecalho}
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
      </>
    );
  }

  const hoje = dataEmSaoPaulo(new Date(agora));
  const temFiltro = busca.trim() !== "" || vendedor !== TODOS;
  const colunas = agruparPorEtapa(filtrarNegociacoes(todas, busca, vendedor === TODOS ? null : vendedor));
  // Sem etapa na URL: a primeira que tem negociação (sem contar a busca, para não pular enquanto digita).
  const etapa = ehEtapa(etapaDaUrl) ? etapaDaUrl : etapaPadrao(agruparPorEtapa(todas));
  const daEtapa = colunas[etapa];
  const nadaEncontrado = temFiltro && ETAPAS.every((e) => colunas[e].length === 0);
  const outra = temFiltro ? outraEtapaComResultado(colunas, etapa) : null;

  const limite = ETAPAS_FECHADAS.includes(etapa) ? (limites[etapa] ?? POR_VEZ_NAS_FECHADAS) : daEtapa.length;
  const visiveis = daEtapa.slice(0, limite);

  const limpar = () => {
    setBusca("");
    setVendedor(TODOS);
  };

  const mover = (negociacao: NegociacaoNoFunil, destino: EtapaFunil) => {
    // Fixa a etapa aberta na URL: depois de mover, a pessoa continua onde estava.
    if (!ehEtapa(etapaDaUrl)) irParaEtapa(etapa);
    movimento.pedir(negociacao, destino);
  };

  return (
    <>
      {cabecalho}
      <div className="flex flex-col gap-5">
        <Tabs
          value={etapa}
          onChange={(_evento, nova: EtapaFunil) => irParaEtapa(nova)}
          variant={largo ? "fullWidth" : "scrollable"}
          // Sem setas no celular: o próximo bloco aparece pela metade, mostrando que há mais.
          scrollButtons={false}
          aria-label="Etapas do funil"
          slotProps={{ indicator: { className: "hidden" }, list: { className: "gap-2" } }}
        >
          {ETAPAS.map((e) => {
            const quantidade = colunas[e].length;
            return (
              <Tab
                key={e}
                value={e}
                id={idDaAba(e)}
                aria-controls={ID_DO_PAINEL}
                aria-label={`${ROTULO_DA_ETAPA[e]}: ${quantidade} ${quantidade === 1 ? "negociação" : "negociações"}`}
                className="min-h-0 max-w-none min-w-28 flex-1 rounded-lg border border-solid border-borda bg-papel px-2 py-3 normal-case text-texto opacity-100 outline-primary focus-visible:outline-2 focus-visible:outline-offset-2 aria-selected:border-primary aria-selected:bg-primary aria-selected:text-primary-contraste"
                label={
                  <span className="flex flex-col items-center">
                    <Typography component="span" variant={largo ? "h4" : "h5"} className="leading-none font-bold">
                      {quantidade}
                    </Typography>
                    <Typography component="span" variant="body2" className="mt-1 font-medium whitespace-nowrap">
                      {ROTULO_DA_ETAPA[e]}
                    </Typography>
                  </span>
                }
              />
            );
          })}
        </Tabs>

        <section id={ID_DO_PAINEL} role="tabpanel" aria-labelledby={idDaAba(etapa)} className="flex flex-col gap-4">
          {nadaEncontrado ? (
            <Paper variant="outlined" className="flex flex-col items-start gap-3 p-5">
              <Typography variant="body2">Nenhuma negociação encontrada com essa busca.</Typography>
              <Button variant="outlined" onClick={limpar}>
                Limpar busca
              </Button>
            </Paper>
          ) : daEtapa.length === 0 ? (
            <Paper variant="outlined" className="flex flex-col items-start gap-3 p-5">
              {outra ? (
                <>
                  <Typography variant="body2">
                    Nada encontrado em {ROTULO_DA_ETAPA[etapa]}. Há {colunas[outra].length} em{" "}
                    {ROTULO_DA_ETAPA[outra]}.
                  </Typography>
                  <Button variant="outlined" onClick={() => irParaEtapa(outra)}>
                    Ir para {ROTULO_DA_ETAPA[outra]}
                  </Button>
                </>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Nenhuma negociação em {ROTULO_DA_ETAPA[etapa]}.
                </Typography>
              )}
            </Paper>
          ) : (
            // A grade segue a largura da área (container query): 1 coluna no celular, 2 no tablet, 3 em 1366px.
            <div className="@container">
              <div className="grid grid-cols-1 gap-4 @xl:grid-cols-2 @4xl:grid-cols-3">
                {visiveis.map((n) => (
                  <CartaoNegociacao
                    key={n.id}
                    negociacao={n}
                    agora={agora}
                    hoje={hoje}
                    mostrarVendedor={ehAdmin}
                    aoMover={(destino) => mover(n, destino)}
                    movendo={movimento.movendoId === n.id}
                  />
                ))}
              </div>
            </div>
          )}

          {daEtapa.length > visiveis.length && (
            <Button
              variant="outlined"
              className="self-center"
              onClick={() => setLimites((atuais) => ({ ...atuais, [etapa]: limite + POR_VEZ_NAS_FECHADAS }))}
            >
              Ver mais ({daEtapa.length - visiveis.length})
            </Button>
          )}
        </section>
      </div>

      <AvisosDeMovimento movimento={movimento} aoVer={irParaEtapa} />
    </>
  );
}
