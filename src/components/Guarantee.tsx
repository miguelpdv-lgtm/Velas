import Link from "next/link";
import { GUARANTEE, waLink } from "@/lib/contact";

/**
 * Garantía de aroma. Responde a la duda de fondo de quien compra una vela
 * por internet: no la puede oler antes.
 */
export function GuaranteeNote({ product }: { product?: string }) {
  return (
    <div className="guarantee">
      <p className="guarantee-title">
        <SealIcon /> Garantía de aroma
      </p>
      <p className="guarantee-text">
        Si al destaparla el aroma no te enamora, te devolvemos tu dinero.{" "}
        {GUARANTEE.days} días, con la vela sin encender.{" "}
        <Link href="/envios#garantia">Ver condiciones</Link>
      </p>
      <a
        className="guarantee-wa"
        href={waLink(
          product
            ? `Hola LUMINNI, tengo una pregunta sobre el aroma de ${product}.`
            : undefined,
        )}
        target="_blank"
        rel="noreferrer"
      >
        <WhatsAppIcon /> ¿Dudas sobre el aroma? Escríbenos por WhatsApp
      </a>
    </div>
  );
}

/** Versión de una línea para el carrito y el checkout. */
export function GuaranteeLine() {
  return (
    <p className="guarantee-line">
      <SealIcon /> <strong>Garantía de aroma:</strong> {GUARANTEE.short}{" "}
      <Link href="/envios#garantia">Condiciones</Link>
    </p>
  );
}

function SealIcon() {
  return (
    <svg className="guarantee-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 2.5l2.2 1.6 2.7-.2.9 2.6 2.3 1.4-.8 2.6.8 2.6-2.3 1.4-.9 2.6-2.7-.2L12 18.5l-2.2-1.6-2.7.2-.9-2.6-2.3-1.4.8-2.6-.8-2.6 2.3-1.4.9-2.6 2.7.2z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M8.6 10.6l2.3 2.3 4.5-4.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function WhatsAppIcon({ className = "wa-icon" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 004.74 1.21h.01c5.46 0 9.9-4.45 9.9-9.91A9.85 9.85 0 0012.04 2zm0 18.15h-.01a8.23 8.23 0 01-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 01-1.26-4.38c0-4.54 3.7-8.24 8.25-8.24 2.2 0 4.27.86 5.83 2.42a8.18 8.18 0 012.41 5.83c0 4.54-3.7 8.23-8.24 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.17.24-.64.8-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.44.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.44-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.23.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"
      />
    </svg>
  );
}
