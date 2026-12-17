import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import CircularProgress from "@mui/material/CircularProgress";
import Typography from "@mui/material/Typography";

interface CarregandoProps {
  texto: string;
}

export function Carregando({ texto }: CarregandoProps) {
  return (
    <div role="status" className="flex items-center gap-3 py-10">
      <CircularProgress size={24} />
      <Typography color="text.secondary">{texto}</Typography>
    </div>
  );
}

interface FalhaProps {
  mensagem: string;
  aoTentarDeNovo?: () => void;
}

export function Falha({ mensagem, aoTentarDeNovo }: FalhaProps) {
  return (
    <Alert
      severity="error"
      action={
        aoTentarDeNovo && (
          <Button color="inherit" size="small" onClick={aoTentarDeNovo}>
            Tentar de novo
          </Button>
        )
      }
    >
      {mensagem}
    </Alert>
  );
}
