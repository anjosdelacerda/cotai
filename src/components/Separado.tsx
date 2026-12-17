import { Fragment, type ReactNode } from "react";

interface SeparadoProps {
  /** Partes vazias (null, false, "") ficam de fora. */
  partes: ReactNode[];
}

/**
 * Junta partes com o ponto do meio, com espaço dos dois lados: "Hyundai · Creta".
 * O espaço vem de margem, porque o espaço comum fica estreito demais nessa fonte.
 * Leitor de tela ouve uma vírgula no lugar do ponto.
 * Único lugar do separador: toda tela e o menu usam este componente.
 */
export default function Separado({ partes }: SeparadoProps) {
  const visiveis = partes.filter((parte) => parte !== null && parte !== undefined && parte !== false && parte !== "");
  return (
    <>
      {visiveis.map((parte, indice) => (
        <Fragment key={indice}>
          {indice > 0 && (
            <>
              <span aria-hidden="true" className="mx-1.5">
                ·
              </span>
              <span className="sr-only">, </span>
            </>
          )}
          {parte}
        </Fragment>
      ))}
    </>
  );
}
