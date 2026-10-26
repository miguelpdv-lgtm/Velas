"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { identifyVisitor, rememberClickId, TIKTOK_PIXEL_ID, trackPage } from "@/lib/tiktok";

/**
 * El código base del TikTok Pixel, tal como lo entrega TikTok (píxel
 * "Ventas"). Va en el <head> del layout como script en línea, no con
 * next/script: tiene que existir `ttq` antes de que React hidrate, porque
 * ViewContent e InitiateCheckout se disparan en efectos que corren durante
 * la hidratación, y sin `ttq` esos eventos se perdían.
 *
 * Lo único que cambia respecto al código de TikTok: el script pesado
 * (events.js, ~160 KB) se descarga cuando la página ya cargó y el
 * navegador está libre, no antes. `ttq` existe desde el principio como
 * cola, así que ningún evento se pierde: se envían en cuanto el script
 * llega. ViewContent, AddToCart, etc. salen además por el servidor
 * (/api/tiktok/event), así que quien se va en el primer segundo también
 * cuenta.
 */
export const TIKTOK_PIXEL_SCRIPT = `!function (w, d, t) {
  w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;var go=function(){var f=document.getElementsByTagName("script")[0];f.parentNode.insertBefore(n,f)};var later=function(){(w.requestIdleCallback||function(c){setTimeout(c,1200)})(go,{timeout:3000})};document.readyState==="complete"?later():w.addEventListener("load",later,{once:!0})};
  ttq.load('${TIKTOK_PIXEL_ID}');
  ttq.page();
}(window, document, 'ttq');`;

/**
 * `ttq.page()` cuenta la primera vista desde el código base; como el sitio
 * navega sin recargar, cada cambio de ruta posterior se cuenta aquí.
 */
export function TikTokPixel() {
  const pathname = usePathname();
  const first = useRef(true);

  // La identidad (cifrada) va antes de cualquier evento de la página.
  useEffect(() => {
    rememberClickId();
    identifyVisitor();
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    trackPage();
  }, [pathname]);

  return null;
}
