"use client";

import { createContext, useContext, useState } from "react";
import Chip from "@mui/material/Chip";
import FormControlLabel from "@mui/material/FormControlLabel";
import FormHelperText from "@mui/material/FormHelperText";
import MenuItem from "@mui/material/MenuItem";
import Switch from "@mui/material/Switch";
import TextField from "@mui/material/TextField";
import { ROTULO_DO_PAPEL, type Papel } from "@/features/auth/types";
import { mascararCelular } from "@/features/negociacoes/campos";
import { esquemaUsuario } from "../esquemas";
import { useFormulario } from "../hooks/useFormulario";
import { useListaDaConfiguracao } from "../hooks/useCadastro";
import type { Base, UsuarioDaLista } from "../types";
import JanelaDoFormulario from "./JanelaDoFormulario";
import TelaDeCadastro, { type PropsDoFormulario } from "./TelaDeCadastro";

const PAPEIS: Papel[] = ["vendedor", "admin"];

const ContextoDoAdmin = createContext<string | null>(null);

function FormularioUsuario({ item, aoFechar, aoSalvar }: PropsDoFormulario<UsuarioDaLista>) {
  const euId = useContext(ContextoDoAdmin);
  const bases = useListaDaConfiguracao<Base>("bases");
  const [nome, setNome] = useState(item?.nome ?? "");
  const [whatsapp, setWhatsapp] = useState(mascararCelular(item?.whatsapp ?? ""));
  const [baseId, setBaseId] = useState(item?.base.id ?? "");
  const [papel, setPapel] = useState<Papel>(item?.papel ?? "vendedor");
  const [ativo, setAtivo] = useState(item?.ativo ?? true);
  const formulario = useFormulario(esquemaUsuario, {
    recurso: "usuarios",
    id: item?.id ?? null,
    aviso: "Usuário salvo.",
    aoSalvar,
  });
  const souEu = item !== null && item.id === euId;

  return (
    <JanelaDoFormulario
      titulo="Editar usuário"
      salvando={formulario.salvando}
      erro={formulario.erroGeral ?? (bases.isError ? bases.error.mensagem : null)}
      aoFechar={aoFechar}
      aoSalvar={() => formulario.salvar({ nome, whatsapp, base_id: baseId, papel, ativo })}
    >
      <TextField
        label="Nome"
        value={nome}
        onChange={(evento) => setNome(evento.target.value)}
        error={Boolean(formulario.erros.nome)}
        helperText={formulario.erros.nome}
        required
        autoFocus
      />
      <TextField
        label="WhatsApp"
        value={whatsapp}
        onChange={(evento) => setWhatsapp(mascararCelular(evento.target.value))}
        error={Boolean(formulario.erros.whatsapp)}
        helperText={formulario.erros.whatsapp ?? "DDD e número, sem o 55."}
        slotProps={{ htmlInput: { inputMode: "tel", autoComplete: "off" } }}
        required
      />
      <TextField
        select
        label="Base"
        value={bases.data ? baseId : ""}
        onChange={(evento) => setBaseId(evento.target.value)}
        error={Boolean(formulario.erros.base_id)}
        helperText={formulario.erros.base_id ?? (bases.isPending ? "Carregando as bases..." : undefined)}
        required
      >
        {(bases.data ?? []).map((b) => (
          <MenuItem key={b.id} value={b.id}>
            {b.nome}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        label="Papel"
        value={papel}
        onChange={(evento) => setPapel(evento.target.value === "admin" ? "admin" : "vendedor")}
        disabled={souEu}
        helperText={souEu ? "Você não pode tirar o seu próprio papel de admin." : undefined}
      >
        {PAPEIS.map((p) => (
          <MenuItem key={p} value={p}>
            {ROTULO_DO_PAPEL[p]}
          </MenuItem>
        ))}
      </TextField>
      <div className="flex flex-col">
        <FormControlLabel
          control={<Switch checked={ativo} onChange={(evento) => setAtivo(evento.target.checked)} />}
          label={ativo ? "Acesso ativo" : "Acesso desativado"}
          disabled={souEu}
        />
        {souEu && <FormHelperText>Você não pode desativar o seu próprio acesso.</FormHelperText>}
      </div>
    </JanelaDoFormulario>
  );
}

interface TelaUsuariosProps {
  euId: string;
}

export default function TelaUsuarios({ euId }: TelaUsuariosProps) {
  return (
    <ContextoDoAdmin.Provider value={euId}>
      <TelaDeCadastro<UsuarioDaLista>
        recurso="usuarios"
        textos={{ carregando: "Carregando os usuários...", vazio: "Nenhum usuário cadastrado.", busca: "Nome, base ou papel" }}
        colunas={[
          { rotulo: "Nome", valor: (u) => u.nome },
          { rotulo: "WhatsApp", valor: (u) => mascararCelular(u.whatsapp) },
          { rotulo: "Base", valor: (u) => u.base.nome ?? u.base.id },
          { rotulo: "Papel", valor: (u) => ROTULO_DO_PAPEL[u.papel] },
          {
            rotulo: "Acesso",
            valor: (u) => (
              <Chip size="small" variant="outlined" color={u.ativo ? "success" : "default"} label={u.ativo ? "Ativo" : "Desativado"} />
            ),
          },
        ]}
        camposDaBusca={(u) => [u.base.nome, ROTULO_DO_PAPEL[u.papel], u.whatsapp]}
        nomeDoItem={(u) => u.nome}
        podeExcluir={false}
        Formulario={FormularioUsuario}
      />
    </ContextoDoAdmin.Provider>
  );
}
