import Alert from "@mui/material/Alert";
import AlertTitle from "@mui/material/AlertTitle";
import Typography from "@mui/material/Typography";
import type { MotivoForaDaTabela } from "@/domain/cotacao/tipos";
import { GERAR_PARA_REGISTRAR, O_QUE_FAZER, TITULO_DO_MOTIVO } from "../formatos";

interface ForaDaTabelaProps {
  motivo: MotivoForaDaTabela;
  mensagem: string;
  /** Na cotação gravada não há mais o que fazer. */
  mostrarOQueFazer?: boolean;
  /** Na simulação nada é gravado: não sugere gerar a cotação para registrar. */
  sugerirRegistrar?: boolean;
}

/** No lugar dos planos: por que o veículo ficou fora da tabela e o que fazer. */
export default function ForaDaTabela({
  motivo,
  mensagem,
  mostrarOQueFazer = true,
  sugerirRegistrar = true,
}: ForaDaTabelaProps) {
  return (
    <Alert severity="warning" variant="outlined" className="items-start">
      <AlertTitle className="font-bold">Fora da tabela: {TITULO_DO_MOTIVO[motivo]}</AlertTitle>
      <Typography variant="body2">{mensagem}</Typography>
      {mostrarOQueFazer && (
        <Typography variant="body2" className="mt-2">
          <strong>O que fazer:</strong> {O_QUE_FAZER[motivo]}
          {sugerirRegistrar && ` ${GERAR_PARA_REGISTRAR}`}
        </Typography>
      )}
    </Alert>
  );
}
