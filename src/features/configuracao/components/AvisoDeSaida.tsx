"use client";

import { useSaidaProtegida } from "../hooks/useSaidaProtegida";
import ConfirmarAcao from "./ConfirmarAcao";

export default function AvisoDeSaida({ sujo }: { sujo: boolean }) {
  const saida = useSaidaProtegida(sujo);
  if (saida.destino === null) return null;
  return (
    <ConfirmarAcao
      titulo="Sair sem salvar?"
      rotuloDoConfirmar="Sair sem salvar"
      rotuloDoCancelar="Continuar editando"
      perigoso
      aoConfirmar={saida.sair}
      aoCancelar={saida.ficar}
    >
      Há mudanças que ainda não foram salvas. Se sair agora, elas se perdem.
    </ConfirmarAcao>
  );
}
