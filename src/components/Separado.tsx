import { Fragment, type ReactNode } from "react";

interface SeparadoProps {
  partes: ReactNode[];
}

export default function Separado({ partes }: SeparadoProps) {
  const visiveis = partes.filter((parte) => parte !== null && parte !== undefined && parte !== false && parte !== "");
  return (
    <>
      {visiveis.map((parte, indice) => (
        <Fragment key={indice}>
          {indice > 0 && (
            <>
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
