"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import InputAdornment from "@mui/material/InputAdornment";
import Paper from "@mui/material/Paper";
import Snackbar from "@mui/material/Snackbar";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import useMediaQuery from "@mui/material/useMediaQuery";
import { useTheme } from "@mui/material/styles";
import AddRounded from "@mui/icons-material/AddRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import { Carregando, Falha } from "@/features/negociacoes/components/EstadoDeCarregamento";
import { useExcluir, useListaDaConfiguracao } from "../hooks/useCadastro";
import { combinaComBusca } from "../regras";
import type { RecursoDeConfiguracao } from "../types";
import ConfirmarExclusao from "./ConfirmarExclusao";

export interface ColunaDoCadastro<T> {
  rotulo: string;
  valor: (item: T) => ReactNode;
  naoQuebra?: boolean;
}

export interface PropsDoFormulario<T> {
  item: T | null;
  aoFechar: () => void;
  aoSalvar: (aviso: string) => void;
}

interface TextosDoCadastro {
  novo?: string;
  carregando: string;
  vazio: string;
  busca: string;
}

interface TelaDeCadastroProps<T extends { id: string }> {
  recurso: RecursoDeConfiguracao;
  textos: TextosDoCadastro;
  colunas: ColunaDoCadastro<T>[];
  camposDaBusca: (item: T) => (string | null)[];
  nomeDoItem: (item: T) => string;
  podeExcluir: boolean;
  Formulario?: (props: PropsDoFormulario<T>) => ReactNode;
  enderecoDoItem?: (item: T) => string;
}

interface Edicao<T> {
  item: T | null;
}

interface AcoesProps<T> {
  item: T;
  aoEditar: (item: T) => void;
  aoExcluir?: (item: T) => void;
  endereco?: string;
}

function Acoes<T>({ item, aoEditar, aoExcluir, endereco }: AcoesProps<T>) {
  return (
    <div className="flex flex-nowrap justify-end gap-2">
      {endereco ? (
        <Button size="small" variant="outlined" component={Link} href={endereco}>
          Abrir
        </Button>
      ) : (
        <Button size="small" variant="outlined" onClick={() => aoEditar(item)}>
          Editar
        </Button>
      )}
      {aoExcluir && (
        <Button size="small" color="error" onClick={() => aoExcluir(item)}>
          Excluir
        </Button>
      )}
    </div>
  );
}

export default function TelaDeCadastro<T extends { id: string }>({
  recurso,
  textos,
  colunas,
  camposDaBusca,
  nomeDoItem,
  podeExcluir,
  Formulario,
  enderecoDoItem,
}: TelaDeCadastroProps<T>) {
  const tema = useTheme();
  const emTabela = useMediaQuery(tema.breakpoints.up("md"));
  const lista = useListaDaConfiguracao<T>(recurso);
  const excluir = useExcluir(recurso);
  const [busca, setBusca] = useState("");
  const [edicao, setEdicao] = useState<Edicao<T> | null>(null);
  const [paraExcluir, setParaExcluir] = useState<T | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  if (lista.isPending) return <Carregando texto={textos.carregando} />;
  if (lista.isError) return <Falha mensagem={lista.error.mensagem} aoTentarDeNovo={() => lista.refetch()} />;

  const encontrados = lista.data.filter((item) => combinaComBusca([nomeDoItem(item), ...camposDaBusca(item)], busca));
  const abrirExclusao = podeExcluir
    ? (item: T) => {
        excluir.reset();
        setParaExcluir(item);
      }
    : undefined;
  const confirmarExclusao = () => {
    if (!paraExcluir) return;
    excluir.mutate(paraExcluir.id, {
      onSuccess: () => {
        setAviso(`${nomeDoItem(paraExcluir)} excluído.`);
        setParaExcluir(null);
      },
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <TextField
          label="Buscar"
          placeholder={textos.busca}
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
        {textos.novo && Formulario && (
          <Button variant="contained" startIcon={<AddRounded />} onClick={() => setEdicao({ item: null })}>
            {textos.novo}
          </Button>
        )}
      </div>

      {lista.data.length === 0 ? (
        <Paper variant="outlined" className="p-5">
          <Typography variant="body2">{textos.vazio}</Typography>
        </Paper>
      ) : encontrados.length === 0 ? (
        <Paper variant="outlined" className="flex flex-col items-start gap-3 p-5">
          <Typography variant="body2">Nada encontrado com essa busca.</Typography>
          <Button variant="outlined" onClick={() => setBusca("")}>
            Limpar busca
          </Button>
        </Paper>
      ) : emTabela ? (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                {colunas.map((coluna) => (
                  <TableCell key={coluna.rotulo}>{coluna.rotulo}</TableCell>
                ))}
                <TableCell>
                  <span className="sr-only">Ações</span>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {encontrados.map((item) => (
                <TableRow key={item.id} hover>
                  {colunas.map((coluna) => (
                    <TableCell key={coluna.rotulo} className={coluna.naoQuebra ? "whitespace-nowrap" : "wrap-anywhere"}>
                      {coluna.valor(item)}
                    </TableCell>
                  ))}
                  <TableCell className="w-px whitespace-nowrap">
                    <Acoes
                      item={item}
                      aoEditar={(i) => setEdicao({ item: i })}
                      aoExcluir={abrirExclusao}
                      endereco={enderecoDoItem?.(item)}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {encontrados.map((item) => (
            <li key={item.id}>
              <Paper variant="outlined" className="flex flex-col gap-2 p-3">
                <dl className="m-0 flex flex-col gap-2">
                  {colunas.map((coluna) => (
                    <div key={coluna.rotulo} className="flex min-w-0 flex-col">
                      <Typography variant="caption" color="text.secondary" component="dt">
                        {coluna.rotulo}
                      </Typography>
                      <Typography variant="body2" component="dd" className="m-0 break-words">
                        {coluna.valor(item)}
                      </Typography>
                    </div>
                  ))}
                </dl>
                <Acoes
                      item={item}
                      aoEditar={(i) => setEdicao({ item: i })}
                      aoExcluir={abrirExclusao}
                      endereco={enderecoDoItem?.(item)}
                    />
              </Paper>
            </li>
          ))}
        </ul>
      )}

      {edicao && Formulario && (
        <Formulario
          item={edicao.item}
          aoFechar={() => setEdicao(null)}
          aoSalvar={(texto) => {
            setEdicao(null);
            setAviso(texto);
          }}
        />
      )}

      {paraExcluir && (
        <ConfirmarExclusao
          nome={nomeDoItem(paraExcluir)}
          excluindo={excluir.isPending}
          erro={excluir.error?.mensagem ?? null}
          aoConfirmar={confirmarExclusao}
          aoFechar={() => setParaExcluir(null)}
        />
      )}

      <Snackbar
        open={aviso !== null}
        autoHideDuration={4000}
        onClose={(_evento, motivo) => {
          if (motivo !== "clickaway") setAviso(null);
        }}
        anchorOrigin={{ vertical: "bottom", horizontal: "center" }}
        sx={{ bottom: { xs: "calc(4rem + env(safe-area-inset-bottom) + 0.5rem)", md: "1.5rem" } }}
      >
        {aviso ? (
          <Alert severity="success" variant="filled" onClose={() => setAviso(null)}>
            {aviso}
          </Alert>
        ) : undefined}
      </Snackbar>
    </div>
  );
}
