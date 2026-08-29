import type { ElementType } from "react";

/**
 * El titular de la casa conserva una sola tipografia y peso; el salto de linea
 * vive en un solo componente en lugar de repetirse en cada pagina.
 */
export function Headline({
  top,
  em,
  as: Tag = "h2" as ElementType,
  size = "d-lg",
  className,
}: {
  top: string;
  em: string;
  as?: ElementType;
  size?: "d-xl" | "d-lg" | "d-md" | "d-sm";
  className?: string;
}) {
  return (
    <Tag className={["display", size, className].filter(Boolean).join(" ")}>
      <span>{top}</span>
      <span className="em">{em}</span>
    </Tag>
  );
}

/** Las letras gigantes de fondo. Decorativas: nunca las lee un lector. */
export function BackdropLetters({ word = "LUMINNI" }: { word?: string }) {
  return (
    <div className="letters" aria-hidden="true">
      {word.split("").map((letter, i) => (
        <span key={`${letter}-${i}`}>{letter}</span>
      ))}
    </div>
  );
}
