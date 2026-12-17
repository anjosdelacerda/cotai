import Typography from "@mui/material/Typography";
import Folha from "./Folha";

/** A mesma página para código mal formado e para código que não existe. */
export default function PropostaNaoEncontrada() {
  return (
    <Folha>
      <main className="flex flex-col gap-2 px-4 py-6 sm:px-8">
        <Typography variant="h6" component="h1" className="font-bold">
          Proposta não encontrada
        </Typography>
        <Typography variant="body1">Não encontramos esta proposta. Confira o link com o seu vendedor.</Typography>
      </main>
    </Folha>
  );
}
