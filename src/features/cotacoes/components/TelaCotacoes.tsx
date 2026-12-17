"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import InputAdornment from "@mui/material/InputAdornment";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import OpenInNewRounded from "@mui/icons-material/OpenInNewRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import Separado from "@/components/Separado";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import { formatarReais } from "@/domain/cotacao/dinheiro";
import type { MotivoForaDaTabela } from "@/domain/cotacao/tipos";
import type { Papel } from "@/features/auth/types";
import { useAgora } from "@/features/funil/hooks/useAgora";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import { caminhoDaProposta } from "@/features/propostas/textos";
import { formatarDataHora, formatarDataHoraCurta, TITULO_DO_MOTIVO } from "../formatos";
import { useListaDeCotacoes } from "../hooks/useCotacao";
import { filtrarCotacoes, paginaDaLista, totalDePaginas } from "../lista";
import { formatarNumeroCotacao } from "../retrato";
import type { CotacaoNaLista, FiltroDeCotacoes } from "../types";
import { situacaoDaValidade, textoDaValidade } from "../validade";

interface TelaCotacoesProps {
  papel: Papel;
}

const FILTROS: { valor: FiltroDeCotacoes; rotulo: string }[] = [
  { valor: "todas", rotulo: "Todas" },
  { valor: "ok", rotulo: "Com planos" },
  { valor: "fora_da_tabela", rotulo: "Fora da tabela" },
];

function ehMotivo(motivo: string): motivo is MotivoForaDaTabela {
  return motivo in TITULO_DO_MOTIVO;
}

/** Nome do plano (pode quebrar linha) e, embaixo, a mensalidade (não quebra). */
function Plano({ cotacao }: { cotacao: CotacaoNaLista }) {
  if (cotacao.status === "fora_da_tabela") return <Typography variant="body2">Sem planos</Typography>;
  if (cotacao.plano === null) return <Typography variant="body2">Sem plano escolhido</Typography>;
  return (
    <div className="flex flex-col">
      <Typography variant="body2" className="break-words">
        {cotacao.plano.nome}
      </Typography>
      <Typography variant="body2" className="font-medium whitespace-nowrap">
        {formatarReais(cotacao.plano.mensalidade_final_centavos)}/mês
      </Typography>
    </div>
  );
}

function Situacao({ cotacao }: { cotacao: CotacaoNaLista }) {
  if (cotacao.status === "ok") return <Chip size="small" variant="outlined" color="success" label="Com planos" />;
  const motivo = cotacao.motivo && ehMotivo(cotacao.motivo) ? TITULO_DO_MOTIVO[cotacao.motivo] : null;
  return (
    <div className="flex flex-col items-start gap-1">
      <Chip size="small" variant="outlined" color="warning" label="Fora da tabela" />
      {motivo && (
        <Typography variant="caption" color="text.secondary">
          {motivo}
        </Typography>
      )}
    </div>
  );
}

function Validade({ cotacao, hoje }: { cotacao: CotacaoNaLista; hoje: string }) {
  const texto = textoDaValidade(cotacao.valida_ate, hoje);
  if (texto === null) {
    return (
      <Typography variant="body2" color="text.secondary">
        Sem validade
      </Typography>
    );
  }
  const vencida = situacaoDaValidade(cotacao.valida_ate, hoje) === "vencida";
  return (
    <Typography
      variant="body2"
      color={vencida ? "error" : "text.primary"}
      className={`whitespace-nowrap ${vencida ? "font-medium" : ""}`}
    >
      {texto}
    </Typography>
  );
}

/** O nome do cliente leva à negociação, sem abrir a cotação junto. */
function LinkDoCliente({ cotacao }: { cotacao: CotacaoNaLista }) {
  return (
    <Link
      href={`/negociacoes/${cotacao.negociacao_id}`}
      onClick={(evento: MouseEvent) => evento.stopPropagation()}
      className="font-medium text-primary"
    >
      {cotacao.cliente.nome}
    </Link>
  );
}

/** Abre a proposta pública em nova aba. Só cotação com planos tem proposta. */
function BotaoProposta({ cotacao }: { cotacao: CotacaoNaLista }) {
  if (cotacao.status !== "ok") return null;
  return (
    <Button
      size="small"
      variant="outlined"
      startIcon={<OpenInNewRounded />}
      href={caminhoDaProposta(cotacao.codigo_publico)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(evento: MouseEvent) => evento.stopPropagation()}
      aria-label={`Proposta nº ${formatarNumeroCotacao(cotacao.numero)} (abre em nova aba)`}
      className="whitespace-nowrap"
    >
      Proposta
    </Button>
  );
}

export default function TelaCotacoes({ papel }: TelaCotacoesProps) {
  const tema = useTheme();
  const emTabela = useMediaQuery(tema.breakpoints.up("md"));
  const router = useRouter();
  const cotacoes = useListaDeCotacoes();
  const agora = useAgora();

  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState<FiltroDeCotacoes>("todas");
  const [paginaPedida, setPaginaPedida] = useState(1);

  if (cotacoes.isPending) return <Carregando texto="Carregando as cotações..." />;
  if (cotacoes.isError) return <Falha mensagem={cotacoes.error.mensagem} aoTentarDeNovo={() => cotacoes.refetch()} />;

  if (cotacoes.data.length === 0) {
    return (
      <Paper variant="outlined" className="flex flex-col items-start gap-3 p-5">
        <Typography variant="h6" component="h2" className="font-bold">
          Nenhuma cotação gerada ainda
        </Typography>
        <Typography variant="body2" color="text.secondary">
          As cotações aparecem aqui depois de geradas na negociação, com número, validade e o plano escolhido.
        </Typography>
        <Button component={Link} href="/negociacoes/nova" variant="contained">
          Nova negociação
        </Button>
      </Paper>
    );
  }

  const ehAdmin = papel === "admin";
  const hoje = dataEmSaoPaulo(new Date(agora));
  const encontradas = filtrarCotacoes(cotacoes.data, busca, filtro);
  const { itens, pagina } = paginaDaLista(encontradas, paginaPedida);
  const abrir = (c: CotacaoNaLista) => router.push(`/cotacoes/${c.id}`);

  const linkDoNumero = (c: CotacaoNaLista) => (
    <Link href={`/cotacoes/${c.id}`} className="font-bold text-primary" onClick={(evento) => evento.stopPropagation()}>
      Nº {formatarNumeroCotacao(c.numero)}
    </Link>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <TextField
          label="Buscar"
          placeholder="Número, cliente ou veículo"
          value={busca}
          onChange={(evento) => {
            setBusca(evento.target.value);
            setPaginaPedida(1);
          }}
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
        <ToggleButtonGroup
          exclusive
          size="small"
          color="primary"
          aria-label="Situação"
          value={filtro}
          onChange={(_evento, valor: FiltroDeCotacoes | null) => {
            if (valor === null) return;
            setFiltro(valor);
            setPaginaPedida(1);
          }}
        >
          {FILTROS.map((f) => (
            <ToggleButton key={f.valor} value={f.valor}>
              {f.rotulo}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>

      {encontradas.length === 0 ? (
        <Paper variant="outlined" className="flex flex-col items-start gap-3 p-5">
          <Typography variant="body2">Nenhuma cotação encontrada com essa busca.</Typography>
          <Button
            variant="outlined"
            onClick={() => {
              setBusca("");
              setFiltro("todas");
              setPaginaPedida(1);
            }}
          >
            Limpar busca
          </Button>
        </Paper>
      ) : emTabela ? (
        <TableContainer component={Paper} variant="outlined">
          {/* Espaço lateral menor nas células para caber em 1366px, inclusive com "Cotado por". */}
          <Table size="small" aria-label="Cotações" className="[&_td]:px-2 [&_th]:px-2">
            <TableHead>
              <TableRow>
                <TableCell>Número</TableCell>
                <TableCell>Data</TableCell>
                <TableCell>Cliente</TableCell>
                <TableCell>Veículo</TableCell>
                <TableCell>Plano e mensalidade</TableCell>
                <TableCell>Situação</TableCell>
                <TableCell>Validade</TableCell>
                {ehAdmin && <TableCell>Cotado por</TableCell>}
                <TableCell>
                  <span className="sr-only">Proposta</span>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {itens.map((c) => (
                <TableRow key={c.id} hover className="cursor-pointer" onClick={() => abrir(c)}>
                  <TableCell className="whitespace-nowrap">{linkDoNumero(c)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    <time dateTime={c.criada_em} title={formatarDataHora(c.criada_em)}>
                      {formatarDataHoraCurta(c.criada_em)}
                    </time>
                  </TableCell>
                  <TableCell className="wrap-anywhere">
                    <LinkDoCliente cotacao={c} />
                  </TableCell>
                  <TableCell className="wrap-anywhere">
                    <Separado partes={[c.veiculo.marca, c.veiculo.modelo, c.veiculo.ano_modelo]} />
                  </TableCell>
                  <TableCell>
                    <Plano cotacao={c} />
                  </TableCell>
                  <TableCell>
                    <Situacao cotacao={c} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Validade cotacao={c} hoje={hoje} />
                  </TableCell>
                  {ehAdmin && <TableCell className="wrap-anywhere">{c.cotado_por ?? "—"}</TableCell>}
                  <TableCell>
                    <BotaoProposta cotacao={c} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {itens.map((c) => (
            <li key={c.id}>
              <Paper variant="outlined" className="flex cursor-pointer flex-col gap-2 p-3" onClick={() => abrir(c)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex flex-col">
                    {linkDoNumero(c)}
                    <Typography variant="caption" color="text.secondary">
                      {formatarDataHoraCurta(c.criada_em)}
                    </Typography>
                  </div>
                  <Situacao cotacao={c} />
                </div>
                <LinkDoCliente cotacao={c} />
                <Typography variant="body2" color="text.secondary">
                  <Separado partes={[c.veiculo.marca, c.veiculo.modelo, c.veiculo.ano_modelo]} />
                </Typography>
                <Plano cotacao={c} />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Validade cotacao={c} hoje={hoje} />
                  {ehAdmin && c.cotado_por && (
                    <Typography variant="caption" color="text.secondary">
                      Cotado por {c.cotado_por}
                    </Typography>
                  )}
                </div>
                {c.status === "ok" && (
                  <div className="flex">
                    <BotaoProposta cotacao={c} />
                  </div>
                )}
              </Paper>
            </li>
          ))}
        </ul>
      )}

      {totalDePaginas(encontradas.length) > 1 && (
        <Pagination
          count={totalDePaginas(encontradas.length)}
          page={pagina}
          onChange={(_evento, nova) => setPaginaPedida(nova)}
          color="primary"
          className="self-center"
          aria-label="Páginas de cotações"
        />
      )}
    </div>
  );
}
