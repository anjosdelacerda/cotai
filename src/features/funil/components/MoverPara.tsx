"use client";

import { useId, useState, type MouseEvent } from "react";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ArrowDropDownRounded from "@mui/icons-material/ArrowDropDownRounded";
import { ROTULO_DA_ETAPA, type EtapaFunil } from "@/features/negociacoes/types";
import { ETAPAS } from "../types";

interface MoverParaProps {
  etapaAtual: EtapaFunil;
  aoEscolher: (destino: EtapaFunil) => void;
  desativado?: boolean;
  /** Texto do botão. No funil, "Mover para"; na negociação, a etapa atual. */
  rotulo?: string;
  /** Para o leitor de tela saber de qual negociação é o botão. */
  descricao?: string;
  /** Ocupa a largura disponível. */
  larguraTotal?: boolean;
  /** Etapas que não entram no menu, além da atual (ex.: a do botão principal do cartão). */
  excluir?: readonly EtapaFunil[];
}

/** Botão com as outras etapas. Funciona com toque e teclado (setas, Enter, Esc). */
export default function MoverPara({
  etapaAtual,
  aoEscolher,
  desativado,
  rotulo = "Mover para",
  descricao,
  larguraTotal = false,
  excluir = [],
}: MoverParaProps) {
  const [ancora, setAncora] = useState<HTMLElement | null>(null);
  const idDoMenu = useId();
  const aberto = ancora !== null;

  const escolher = (destino: EtapaFunil) => {
    setAncora(null);
    aoEscolher(destino);
  };

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        endIcon={<ArrowDropDownRounded />}
        onClick={(evento: MouseEvent<HTMLElement>) => setAncora(evento.currentTarget)}
        disabled={desativado}
        fullWidth={larguraTotal}
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls={aberto ? idDoMenu : undefined}
        aria-label={descricao ? `${rotulo}: ${descricao}` : undefined}
      >
        {rotulo}
      </Button>
      <Menu id={idDoMenu} anchorEl={ancora} open={aberto} onClose={() => setAncora(null)}>
        {ETAPAS.filter((etapa) => etapa !== etapaAtual && !excluir.includes(etapa)).map((etapa) => (
          <MenuItem key={etapa} onClick={() => escolher(etapa)}>
            {ROTULO_DA_ETAPA[etapa]}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}
