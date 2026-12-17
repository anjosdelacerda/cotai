import type { ReactNode } from "react";
import Typography from "@mui/material/Typography";

interface CabecalhoPaginaProps {
  titulo: string;
  descricao?: string;
  /** Botões ou links da página, alinhados à direita no desktop. */
  acoes?: ReactNode;
}

export default function CabecalhoPagina({ titulo, descricao, acoes }: CabecalhoPaginaProps) {
  return (
    <header className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-1">
        <Typography variant="h5" component="h1" className="font-bold">
          {titulo}
        </Typography>
        {descricao && (
          <Typography variant="body2" color="text.secondary">
            {descricao}
          </Typography>
        )}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </header>
  );
}
