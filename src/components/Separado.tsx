import { Fragment, type ReactNode } from "react";

interface SeparadoProps {
  /** Partes vazias (null, false, "") ficam de fora. */
  partes: ReactNode[];
}

/**
 * Junta partes com o ponto do meio, com o mesmo espaço dos dois lados: "Hyundai · Creta".
 * O ponto é desenhado com CSS e o espaço vem de margem igual dos dois lados: o caractere "·"
 * e o espaço comum dessa fonte não ficam simétricos.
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
              {/* Ponto desenhado (não o caractere "·", que nessa fonte fica mais perto de um lado). */}
              <span aria-hidden="true" className="mx-1.5 inline-block size-1 rounded-full bg-current align-middle" />
              <span className="sr-only">, </span>
            </>
          )}
          {parte}
        </Fragment>
      ))}
    </>
  );
}
