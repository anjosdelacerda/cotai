import Link from "next/link";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import Paper from "@mui/material/Paper";
import Typography from "@mui/material/Typography";
import { formatarDataHora } from "@/features/cotacoes/formatos";
import { formatarNumeroCotacao } from "@/features/cotacoes/retrato";
import type { CotacaoDaNegociacao } from "../types";

interface ListaCotacoesProps {
  cotacoes: CotacaoDaNegociacao[];
}

/** As cotações já geradas nesta negociação, da mais nova para a mais antiga. */
export default function ListaCotacoes({ cotacoes }: ListaCotacoesProps) {
  return (
    <section aria-labelledby="titulo-cotacoes" className="flex flex-col gap-3">
      <Typography id="titulo-cotacoes" variant="subtitle1" component="h2" className="font-bold">
        Cotações geradas
      </Typography>
      {cotacoes.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          Nenhuma cotação gerada ainda.
        </Typography>
      ) : (
        <Paper variant="outlined" component="ul" className="m-0 flex list-none flex-col divide-y divide-borda p-0">
          {cotacoes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="flex flex-col">
                <Typography variant="body2" className="font-bold">
                  Nº {formatarNumeroCotacao(c.numero)}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {formatarDataHora(c.criada_em)}
                </Typography>
              </div>
              <div className="flex items-center gap-2">
                <Chip
                  size="small"
                  variant="outlined"
                  color={c.status === "ok" ? "success" : "warning"}
                  label={c.status === "ok" ? "Com planos" : "Fora da tabela"}
                />
                <Button component={Link} href={`/cotacoes/${c.id}`} size="small">
                  Ver
                </Button>
              </div>
            </li>
          ))}
        </Paper>
      )}
    </section>
  );
}
