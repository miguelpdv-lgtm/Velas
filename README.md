# LUMINNI

> Objetos de otros mundos.

Sitio de Luminni, una casa que publica **colecciones de objetos aromáticos que
pertenecen a otros mundos**. No es una tienda de velas: una colección es un
universo, un producto es un personaje, y la fragancia es parte de su historia.

Next.js 15 (App Router) · TypeScript · CSS propio, sin framework · pagos con
Bold (Colombia).

---

## Correr el proyecto

```bash
npm install
cp .env.example .env.local     # ya está hecho; llena las llaves cuando las tengas
npm run dev                    # http://localhost:3000
```

Otros scripts: `npm run build`, `npm start`, `npm run lint`, `npm run typecheck`.

Sin llaves de pasarela el checkout corre en **modo sandbox**: el pedido llega
hasta la página de confirmación sin generar ningún cobro.

---

## Idioma

Toda la interfaz está en **español**. Lo único que se mantiene en inglés son los
**nombres de los personajes** (Pumpkin King, The Lost Bride…), que son nombres
propios, y siempre van acompañados de su alias en español entre comillas —
"El Rey Calabaza"—, igual que en el diseño de referencia.

Las rutas también están en español: `/colecciones`, `/objetos/[slug]`,
`/manifiesto`, `/contacto`, `/envios`.

---

## Dirección de arte

### Tipografía

Las familias son las de siempre: **Bodoni Moda** (display), **Geist** (texto) y
**Geist Mono** (etiquetas y numeración). Lo que cambió es cómo se componen.

El titular de la casa siempre se parte en dos líneas con **la misma familia,
peso, tamaño y tratamiento tipográfico**. Ese quiebre limpio vive en un solo componente,
`components/Headline.tsx`:

```tsx
<Headline top="Creamos objetos" em="de otros mundos." />
```

Las **letras gigantes de fondo** (`<BackdropLetters />`) escriben LUMINNI a
través de una sección al 12% de opacidad, con la segunda y cuarta letra
desplazadas hacia abajo. Se usa en el newsletter y en el manifiesto.

### Temas de sección

El recorrido ya no es todo negro. Cada sección declara un tema con
`data-theme`, y todos los componentes leen tokens, así que funcionan igual
sobre cualquier fondo:

| Tema | Fondo | Uso |
| --- | --- | --- |
| `obsidian` | `#0C0C0B` | Portada, colección, producto |
| `bone` | `#E9E4DA` | Manifiesto, medios de pago, la bolsa |
| `dusk` | `#1B1B18` | Sección "Cada llama esconde una historia" |
| `clay` | `#B3ADA2` | Próxima colección (acento oxblood `#6F2F20`) |
| `ember` | `#BB603B` | Newsletter |

El acento base es **`#BB603B`**. Cada colección puede traer el suyo en
`collections.ts`; los neutros nunca cambian.

### Portada

Fotografía a sangre, composición a la izquierda, índice vertical al margen
(`01 / 04`), nota al margen abajo a la derecha y guía de scroll abajo a la
izquierda. El degradado de `.hero-overlay` hunde el lado izquierdo de la
imagen: eso es lo que mantiene el titular legible sin oscurecer la foto
entera. La imagen respira muy lentamente (`@keyframes breathe`) y es lo único
que se mueve solo en toda la portada.

---

## El sistema de colecciones

Todo el sitio se genera desde **`src/lib/collections.ts`**. Halloween no está
escrito en la interfaz: es simplemente la colección con `status: "current"`.

Para publicar la siguiente colección:

1. Agrega un objeto `Collection` (nombre, año, `number`, `accent`, `products`).
2. Añádelo al arreglo `collections`.
3. Pasa la colección vieja a `status: "archive"` y la nueva a `"current"`.

Se actualizan solos: la portada, el bloque de colección de la home, la página
`/colecciones/<slug>`, las páginas `/objetos/<slug>`, la numeración
(`CHRISTMAS · 01 / 04`), la navegación anterior/siguiente, el sitemap y el pie.

Cada producto lleva `display` (el nombre partido en dos líneas), `alias` (el
nombre en español), `inspiration`, `quote`, `scent`, `scentDescription` y
`notes`. La información de fragancias es la de la referencia:

| # | Personaje | Alias | Fragancia |
| --- | --- | --- | --- |
| 01 | Pumpkin King | El Rey Calabaza | Reinado de otoño |
| 02 | The Lost Bride | La Novia Perdida | Ramo marchito |
| 03 | The Lonely Creature | La Criatura Solitaria | Jardín abandonado |
| 04 | Strange Man | El Hombre Extraño | Marea errática |

Precio: **$69.000 COP**, 147 g. Descuento de lanzamiento del 10% hasta el 31 de octubre de 2026.

---

## Fotografía

Toda la fotografía pasa por `src/components/Media.tsx`, que envuelve
`next/image` con `fill`. El contenedor manda: él define el recorte
(`aspect-ratio`) y debe tener `position: relative`. El encuadre lo decide cada
foto con su `focus` (`object-position`), para que el motivo no se pierda al
recortar.

Las fuentes son **de Unsplash, provisionales**, y viven en `collections.ts`:

| Dónde | Motivo |
| --- | --- |
| Portada Halloween | Vela en vaso, luz cálida |
| 01 Pumpkin King | Tres velas de cera encendidas |
| 02 The Lost Bride | Ramo de rosas rojas oscuras |
| 03 The Lonely Creature | Musgo y hojarasca en bosque oscuro |
| 04 Strange Man | Mar oscuro y agitado |
| Portada Christmas | Árbol iluminado (velado en la sección) |

Para pasar a fotografía propia, cambia el `src` por una ruta local
(`/objetos/pumpkin-king.jpg`) y quita `remotePatterns` de `next.config.ts`.
Nada más cambia. Formato recomendado: 4:5 para las piezas de la rejilla,
horizontal amplio para la portada y la banda de producto.

> **Al elegir fotos, revísalas completas.** Tres de las imágenes del diseño de
> referencia no servían: una mostraba velas de otra marca con la etiqueta
> legible, otra era un árbol de Navidad asignado a un producto de Halloween, y
> otra una lámpara turquesa. Los filtros de la maqueta las disimulaban.

---

## Pagos y envíos (Colombia)

**Bold** — tarjeta, PSE, Nequi y Daviplata. Stripe no se usa a propósito: no
procesa pagos domésticos colombianos.

| Archivo | Rol |
| --- | --- |
| `src/lib/payments.ts` | Firma de integridad, sesión de checkout, verificación de webhook |
| `src/app/api/checkout/route.ts` | Recalcula precios y envío en el servidor, firma el total |
| `src/app/api/bold/webhook/route.ts` | Eventos de pago con firma HMAC verificada; marca la orden pagada/rechazada |
| `src/lib/shipping.ts` | Zonas, tarifas, umbral de envío gratis, 33 departamentos |
| `src/lib/orders.ts` | Persistencia del pedido en Supabase (puente checkout → webhook) |
| `src/app/api/orders/[reference]/route.ts` | Estado del pedido, solo lectura, consumido por `/checkout/confirmacion` |

El navegador solo manda slugs y cantidades. Precios, envío y el total firmado se
calculan en el servidor, así que nada de dinero se puede editar desde el
cliente.

Bold se lanza desde el cliente (`CheckoutForm.tsx` carga su script y abre
`new BoldCheckout({...}).open()`), a diferencia de otras pasarelas que son un
redirect GET plano — por eso `payments.ts` solo arma la sesión firmada, no
la URL de checkout.

### Para salir a producción (Bold)

1. Bold → Llaves → copia la llave de identidad y la llave secreta (ambas del mismo ambiente: prueba o real).
2. Llena `.env.local` (ver `.env.example`) y pon `NEXT_PUBLIC_SITE_URL` con el dominio real.
3. Apunta el webhook de Bold a `https://<sitio>/api/bold/webhook`.

### Persistencia: Supabase

El webhook solo recibe una referencia de pago — la dirección se guarda en
Supabase en el momento del checkout, bajo esa misma referencia, para que
quede disponible después (fulfilment, soporte, lo que haga falta).

1. Crea un proyecto en Supabase y corre las migraciones en `supabase/migrations/`.
2. Copia `SUPABASE_URL` y el `service_role` key (Settings → API) a `.env.local`.

`markOrderShipped`/`markOrderShipmentError` en `src/lib/orders.ts` y las
columnas `carrier`/`tracking_number`/`track_url`/`label_url` de la tabla
`orders` son genéricas — no hay ninguna transportadora conectada hoy, quedan
ahí para lo que se conecte después.

### Tarifas de envío

Servientrega, servicio "Mercancía Premier 1 a 6 kg", tarifario vigente desde
2026-08-01 (fila contado + normal + terrestre — el checkout siempre paga por
adelantado con Bold, sin contraentrega ni same-day). Se cobra por peso real
(297 g por vela: 147 g de cera + ~150 g de frasco, más 100 g de empaque fijo
por envío) más el sobreflete (1% del valor declarado, con un mínimo que sube
en zonas de difícil acceso). Editable en `src/lib/shipping.ts`.

| Zona | Primer kilo | Kilo adicional | Entrega |
| --- | --- | --- | --- |
| Bogotá y Cundinamarca | $16.950 | $4.750 | 1–2 días |
| Atlántico (origen, Barranquilla) | $11.500 | $4.400 | 1–2 días |
| Ciudades principales | $17.550 | $4.850 | 2–4 días |
| Resto del país | $19.500 | $4.950 | 3–6 días |
| Zonas de difícil acceso | $34.500 | $12.000 | 6–10 días |

Gratis sobre **$180.000**. La cotización se muestra en el checkout antes de
pagar, y también dentro de la bolsa — nunca después.

El mapeo departamento → zona (`DEPARTMENTS` en `shipping.ts`) es una
aproximación por cercanía/tamaño de ciudad, no la tabla oficial ciudad-por-
ciudad de Servientrega — ajústalo si tienes esa tabla.

---

## Movimiento

`src/components/Motion.tsx` tiene todo el sistema: `Reveal` (aparición con
desplazamiento, y una variante enmascarada para titulares), `Parallax` y
`useScrolledPast`.

Por debajo de **760px** se apaga la capa cinematográfica a propósito: sin
parallax, sin filtros de desenfoque, sin grano, revelados más cortos y sin
retardos. La mayoría de los pedidos reales llegan del celular, así que móvil
recibe velocidad en vez de atmósfera. `prefers-reduced-motion` lo desactiva
todo.

> Si un titular se ve **cortado**, casi siempre es porque su contenedor es más
> angosto que el texto: `Reveal` enmascarado usa `overflow: hidden`. La
> solución es ensanchar el contenedor, no reducir la máscara.

---

## Estructura

```
src/
  app/
    page.tsx                     portada
    colecciones/                 índice + [slug]
    objetos/[slug]/              página de producto
    manifiesto, contacto, envios
    checkout/                    formulario + confirmacion
    api/                         checkout, subscribe, bold/webhook, orders/[reference]
    globals.css                  todo el sistema de diseño
  components/                    Hero, Piece, Plate, Headline, Motion, Nav, BagDrawer…
  context/BagContext.tsx         estado de la bolsa, persistido en localStorage
  lib/                           collections, shipping, payments, orders, money
```
