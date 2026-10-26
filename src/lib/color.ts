/**
 * Texto sobre el tinte de una vela: casi negro o hueso, el que tenga más
 * contraste (WCAG). Los tintes oscuros (The Lost Bride, Strange Man) llevan
 * texto claro; los claros, oscuro.
 */
const DARK = "#050505";
const LIGHT = "#f4efe6";

function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function onTint(hex: string): string {
  const l = luminance(hex);
  const withDark = (l + 0.05) / (luminance(DARK) + 0.05);
  const withLight = (luminance(LIGHT) + 0.05) / (l + 0.05);
  return withDark >= withLight ? DARK : LIGHT;
}
