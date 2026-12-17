import { marca } from "@/config/marca";

type VarianteLogo = "completo" | "simbolo";
/** "claro": para fundo verde (a cor principal do tema). */
type TomLogo = "padrao" | "claro";

interface LogoProps {
  variante?: VarianteLogo;
  /** Altura do símbolo em pixels. */
  tamanho?: number;
  tom?: TomLogo;
}

interface SimboloProps {
  tamanho: number;
  rotulo?: string;
  tom: TomLogo;
}

function Simbolo({ tamanho, rotulo, tom }: SimboloProps) {
  const claro = tom === "claro";
  return (
    <svg
      width={tamanho}
      height={tamanho}
      viewBox="0 0 48 48"
      fill="none"
      role={rotulo ? "img" : undefined}
      aria-label={rotulo}
      aria-hidden={rotulo ? undefined : true}
      className="shrink-0"
    >
      {/* Telhado em arco */}
      <path
        d="M7 27 C 11 11, 37 11, 41 27"
        strokeWidth={4.5}
        strokeLinecap="round"
        className={claro ? "stroke-primary-contraste" : "stroke-primary"}
      />
      {/* Estrada */}
      {/* Na versão clara, a estrada fica branca e o tracejado na cor da faixa. */}
      <path
        d="M6 37 H 42"
        strokeWidth={6}
        strokeLinecap="round"
        className={claro ? "stroke-primary-contraste" : "stroke-secondary"}
      />
      <path
        d="M12 37 H 36"
        strokeWidth={1.5}
        strokeDasharray="4 4"
        className={claro ? "stroke-primary" : "stroke-papel"}
      />
    </svg>
  );
}

export default function Logo({ variante = "completo", tamanho = 32, tom = "padrao" }: LogoProps) {
  if (variante === "simbolo") {
    return <Simbolo tamanho={tamanho} rotulo={marca.nome} tom={tom} />;
  }

  return (
    <span className="inline-flex items-center gap-2">
      <Simbolo tamanho={tamanho} tom={tom} />
      <span
        className={`font-sans font-bold leading-none tracking-tight ${tom === "claro" ? "text-primary-contraste" : "text-primary"}`}
        style={{ fontSize: tamanho * 0.62 }}
      >
        {marca.nome}
      </span>
    </span>
  );
}
