"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Autocomplete from "@mui/material/Autocomplete";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import Typography from "@mui/material/Typography";
import CampoDinheiro from "@/components/CampoDinheiro";
import { dataEmSaoPaulo } from "@/domain/cotacao/datas";
import { lerReais } from "@/domain/cotacao/dinheiro";
import type { TipoVeiculo } from "@/domain/cotacao/tipos";
import { ANO_ZERO_KM, MENSAGEM_FIPE_FORA, type ItemFipe } from "@/services/fipe.service";
import { acharPeloNome, filtrarEstados, filtrarPorNome, type OpcaoDeEstado } from "../busca";
import { formatarPlaca } from "../campos";
import { nomeDoEstado } from "../estados";
import {
  AVISO_SEM_ANO,
  estadoObrigatorio,
  FIPE_VAZIA,
  idDoCampo,
  ufsDaBase,
  type ErrosDoFormulario,
  type EstadoVeiculo,
} from "../formulario";
import { useAnosFipe, useBuscarValorFipe, useMarcasFipe, useModelosFipe } from "../hooks/useFipe";
import { ROTULO_DO_TIPO, type BaseComRegionais } from "../types";

export type AtualizarVeiculo = (atualizar: (anterior: EstadoVeiculo) => EstadoVeiculo) => void;

interface CamposVeiculoProps {
  veiculo: EstadoVeiculo;
  aoMudar: AtualizarVeiculo;
  erros: ErrosDoFormulario;
  bases: BaseComRegionais[];
  base: string;
  aoMudarBase: (base: string) => void;
  /** A simulação não precisa de placa. */
  comPlaca?: boolean;
  desativado?: boolean;
}

const TIPOS: TipoVeiculo[] = ["carro", "moto", "caminhao"];
const nomeFipe = (item: ItemFipe) => item.name;

/** Busca da lista: sem maiúscula, acento, espaço, traço, ponto e barra, palavras em qualquer ordem. */
const filtrar = (opcoes: ItemFipe[], { inputValue }: { inputValue: string }) =>
  filtrarPorNome(opcoes, inputValue, nomeFipe);

/** O código da FIPE cujo nome inteiro é o digitado: vale como escolhido na lista. */
function codigoIgual(opcoes: ItemFipe[] | undefined, texto: string): string | null {
  return acharPeloNome(opcoes, texto, nomeFipe)?.code ?? null;
}

function rotuloDoAno(item: ItemFipe): string {
  return item.name.replace(String(ANO_ZERO_KM), "Zero km");
}

function anoDoItem(item: ItemFipe): string {
  const ano = Number(item.code.split("-")[0]);
  return ano === ANO_ZERO_KM ? dataEmSaoPaulo(new Date()).slice(0, 4) : String(ano);
}

export default function CamposVeiculo({
  veiculo,
  aoMudar,
  erros,
  bases,
  base,
  aoMudarBase,
  comPlaca = true,
  desativado,
}: CamposVeiculoProps) {
  const marcas = useMarcasFipe(veiculo.tipo);
  const modelos = useModelosFipe(veiculo.tipo, veiculo.fipe.marca);
  const anos = useAnosFipe(veiculo.tipo, veiculo.fipe.marca, veiculo.fipe.modelo);
  const buscarValor = useBuscarValorFipe();
  const [valorFalhou, setValorFalhou] = useState(false);

  const baseEscolhida = bases.find((b) => b.id === base);
  const ufs = ufsDaBase(baseEscolhida);
  const ufObrigatoria = estadoObrigatorio(baseEscolhida);
  const fipeFora = marcas.isError || modelos.isError || anos.isError || valorFalhou;
  const estados: OpcaoDeEstado[] = ufs
    .map((uf) => ({ uf, nome: nomeDoEstado(uf) ?? uf }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const estadoEscolhido = estados.find((estado) => estado.uf === veiculo.uf) ?? null;

  // Nome inteiro digitado antes de a lista chegar (ou vindo da negociação salva): vale como escolhido,
  // para a próxima lista carregar.
  const marcaDigitada = codigoIgual(marcas.data, veiculo.marca);
  useEffect(() => {
    if (marcaDigitada === null) return;
    aoMudar((v) =>
      v.fipe.marca === null && codigoIgual(marcas.data, v.marca) === marcaDigitada
        ? { ...v, fipe: { ...v.fipe, marca: marcaDigitada } }
        : v,
    );
  }, [marcaDigitada, marcas.data, aoMudar]);

  const modeloDigitado = codigoIgual(modelos.data, veiculo.modelo);
  useEffect(() => {
    if (modeloDigitado === null) return;
    aoMudar((v) =>
      v.fipe.modelo === null && codigoIgual(modelos.data, v.modelo) === modeloDigitado
        ? { ...v, fipe: { ...v.fipe, modelo: modeloDigitado } }
        : v,
    );
  }, [modeloDigitado, modelos.data, aoMudar]);

  const mudarTipo = (tipo: TipoVeiculo) =>
    aoMudar((v) => ({
      ...v,
      tipo,
      // Outra lista da FIPE: o que veio dela não vale mais.
      marca: v.fipe.marca !== null ? "" : v.marca,
      modelo: v.fipe.modelo !== null ? "" : v.modelo,
      ano: v.fipe.ano !== null ? "" : v.ano,
      valor: v.fipe.valor ? null : v.valor,
      fipe: FIPE_VAZIA,
    }));

  /** Trocar a marca limpa modelo, ano e valor que vieram da FIPE, para não misturar carros. */
  const mudarMarca = (texto: string, codigo: string | null) =>
    aoMudar((v) => {
      if (texto === v.marca && codigo === v.fipe.marca) return v;
      return {
        ...v,
        marca: texto,
        modelo: v.fipe.modelo !== null ? "" : v.modelo,
        ano: v.fipe.ano !== null ? "" : v.ano,
        valor: v.fipe.valor ? null : v.valor,
        fipe: { ...FIPE_VAZIA, marca: codigo },
      };
    });

  const mudarModelo = (texto: string, codigo: string | null) =>
    aoMudar((v) => {
      if (texto === v.modelo && codigo === v.fipe.modelo) return v;
      return {
        ...v,
        modelo: texto,
        ano: v.fipe.ano !== null ? "" : v.ano,
        valor: v.fipe.valor ? null : v.valor,
        fipe: { ...v.fipe, modelo: codigo, ano: null, valor: false, rotuloDoAno: null },
      };
    });

  const escolherAno = (item: ItemFipe) => {
    const { marca, modelo } = veiculo.fipe;
    aoMudar((v) => ({
      ...v,
      ano: anoDoItem(item),
      fipe: { ...v.fipe, ano: item.code, rotuloDoAno: rotuloDoAno(item) },
    }));
    if (marca === null || modelo === null) return;

    setValorFalhou(false);
    buscarValor(veiculo.tipo, marca, modelo, item.code)
      .then((resposta) => {
        const centavos = lerReais(resposta.price);
        if (centavos === null) throw new Error("preço ilegível");
        // Só aplica se a pessoa ainda está no mesmo ano (pode ter trocado enquanto esperava).
        aoMudar((v) =>
          v.fipe.ano === item.code && v.fipe.modelo === modelo
            ? { ...v, valor: centavos, fipe: { ...v.fipe, valor: true } }
            : v,
        );
      })
      .catch(() => setValorFalhou(true));
  };

  const ajudaDoAno =
    erros.ano ??
    (veiculo.fipe.rotuloDoAno ? `FIPE: ${veiculo.fipe.rotuloDoAno}` : veiculo.ano.trim() === "" ? AVISO_SEM_ANO : undefined);

  return (
    <div className="flex flex-col gap-4">
      {fipeFora && (
        <Alert severity="warning" role="status">
          {MENSAGEM_FIPE_FORA}
        </Alert>
      )}

      <div className="flex flex-col gap-1">
        <Typography variant="body2" color="text.secondary" component="span" id="rotulo-tipo">
          Tipo do veículo
        </Typography>
        <ToggleButtonGroup
          id={idDoCampo("tipo")}
          exclusive
          color="primary"
          aria-labelledby="rotulo-tipo"
          value={veiculo.tipo}
          onChange={(_e, tipo: TipoVeiculo | null) => tipo && mudarTipo(tipo)}
          disabled={desativado}
          className="w-full"
        >
          {TIPOS.map((tipo) => (
            <ToggleButton key={tipo} value={tipo} className="flex-1">
              {ROTULO_DO_TIPO[tipo]}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Autocomplete
          freeSolo
          options={marcas.data ?? []}
          filterOptions={filtrar}
          getOptionLabel={(o) => (typeof o === "string" ? o : o.name)}
          getOptionKey={(o) => (typeof o === "string" ? o : o.code)}
          loading={marcas.isFetching}
          value={null}
          inputValue={veiculo.marca}
          onInputChange={(_e, texto, motivo) => {
            if (motivo === "input") mudarMarca(texto, codigoIgual(marcas.data, texto));
            if (motivo === "clear") mudarMarca("", null);
          }}
          onChange={(_e, escolha) => {
            if (escolha === null) return;
            if (typeof escolha === "string") mudarMarca(escolha, codigoIgual(marcas.data, escolha));
            else mudarMarca(escolha.name, escolha.code);
          }}
          disabled={desativado}
          renderInput={(params) => (
            <TextField
              {...params}
              id={idDoCampo("marca")}
              label="Marca"
              required
              error={Boolean(erros.marca)}
              helperText={erros.marca ?? "Escolha na lista da FIPE ou digite."}
            />
          )}
        />

        <Autocomplete
          freeSolo
          options={modelos.data ?? []}
          filterOptions={filtrar}
          getOptionLabel={(o) => (typeof o === "string" ? o : o.name)}
          getOptionKey={(o) => (typeof o === "string" ? o : o.code)}
          loading={modelos.isFetching}
          value={null}
          inputValue={veiculo.modelo}
          onInputChange={(_e, texto, motivo) => {
            if (motivo === "input") mudarModelo(texto, codigoIgual(modelos.data, texto));
            if (motivo === "clear") mudarModelo("", null);
          }}
          onChange={(_e, escolha) => {
            if (escolha === null) return;
            if (typeof escolha === "string") mudarModelo(escolha, codigoIgual(modelos.data, escolha));
            else mudarModelo(escolha.name, escolha.code);
          }}
          disabled={desativado}
          renderInput={(params) => (
            <TextField
              {...params}
              id={idDoCampo("modelo")}
              label="Modelo"
              required
              error={Boolean(erros.modelo)}
              helperText={erros.modelo ?? (veiculo.fipe.marca ? "Escolha na lista ou digite." : undefined)}
            />
          )}
        />

        <Autocomplete
          freeSolo
          options={anos.data ?? []}
          getOptionLabel={(o) => (typeof o === "string" ? o : rotuloDoAno(o))}
          getOptionKey={(o) => (typeof o === "string" ? o : o.code)}
          filterOptions={(opcoes) => opcoes}
          loading={anos.isFetching}
          value={null}
          inputValue={veiculo.ano}
          onInputChange={(_e, texto, motivo) => {
            if (motivo !== "input" && motivo !== "clear") return;
            const ano = motivo === "clear" ? "" : texto.replace(/\D/g, "").slice(0, 4);
            aoMudar((v) => ({ ...v, ano, fipe: { ...v.fipe, ano: null, rotuloDoAno: null } }));
          }}
          onChange={(_e, escolha) => {
            if (escolha !== null && typeof escolha !== "string") escolherAno(escolha);
          }}
          disabled={desativado}
          renderInput={(params) => (
            <TextField
              {...params}
              id={idDoCampo("ano")}
              label="Ano do modelo"
              error={Boolean(erros.ano)}
              helperText={ajudaDoAno}
              slotProps={{
                ...params.slotProps,
                htmlInput: { ...params.slotProps.htmlInput, inputMode: "numeric" },
              }}
            />
          )}
        />

        <CampoDinheiro
          id={idDoCampo("valor")}
          label="Valor FIPE"
          required
          valor={veiculo.valor}
          aoMudar={(valor) => aoMudar((v) => ({ ...v, valor, fipe: { ...v.fipe, valor: false } }))}
          error={Boolean(erros.valor)}
          helperText={erros.valor ?? (veiculo.fipe.valor ? "Valor da FIPE. Pode ajustar." : undefined)}
          disabled={desativado}
        />

        <TextField
          id={idDoCampo("base")}
          select
          label="Base"
          required
          value={bases.some((b) => b.id === base) ? base : ""}
          onChange={(e) => aoMudarBase(e.target.value)}
          error={Boolean(erros.base)}
          helperText={erros.base}
          disabled={desativado}
        >
          {bases.map((b) => (
            <MenuItem key={b.id} value={b.id}>
              {b.nome}
            </MenuItem>
          ))}
        </TextField>

        {/* Só da lista (sem texto livre). "sp" ou "são p" acham São Paulo; Enter escolhe o primeiro. */}
        <Autocomplete
          options={estados}
          value={estadoEscolhido}
          onChange={(_e, escolha) => aoMudar((v) => ({ ...v, uf: escolha?.uf ?? "" }))}
          filterOptions={(opcoes, { inputValue }) => filtrarEstados(opcoes, inputValue)}
          getOptionLabel={(estado) => `${estado.nome} (${estado.uf})`}
          getOptionKey={(estado) => estado.uf}
          isOptionEqualToValue={(opcao, valor) => opcao.uf === valor.uf}
          autoHighlight
          noOptionsText="Nenhum estado atendido por esta base com esse nome."
          disabled={desativado}
          renderInput={(params) => (
            <TextField
              {...params}
              id={idDoCampo("uf")}
              label="Estado de circulação"
              required={ufObrigatoria}
              placeholder={ufObrigatoria ? "Digite a sigla ou o nome" : "Sem estado"}
              error={Boolean(erros.uf)}
              helperText={erros.uf ?? (ufObrigatoria ? undefined : "Opcional: esta base atende uma regional só.")}
            />
          )}
        />

        {comPlaca && (
          <TextField
            id={idDoCampo("placa")}
            label="Placa (opcional)"
            placeholder="ABC-1234 ou ABC1D23"
            value={veiculo.placa}
            onChange={(e) => aoMudar((v) => ({ ...v, placa: formatarPlaca(e.target.value) }))}
            error={Boolean(erros.placa)}
            helperText={erros.placa}
            disabled={desativado}
            slotProps={{ htmlInput: { autoCapitalize: "characters", maxLength: 8 } }}
          />
        )}
      </div>
    </div>
  );
}
