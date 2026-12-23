# LUMINNI · La forma del aroma

Tienda de velas aromáticas para el hogar. Next.js 15, TypeScript y CSS. La colección Signature utiliza la firma y los símbolos vectoriales del manual y las familias Bodoni Moda, Cormorant Garamond y DM Sans, alojadas localmente con sus licencias.

## Desarrollo

Usa Node.js 20.9 o posterior. Ejecuta `npm ci` y `npm run dev`. Para probar la compilación ejecuta `npm run lint`, `npm run typecheck`, `npm run build` y `npm start`.

Sin configuración de Supabase ni Bold, fuera de producción de Vercel, se muestra un catálogo de prueba a $39.900 COP por vela. El pago de prueba no genera cobros. Las suscripciones necesitan Supabase.

## Activación de Signature

1. Aplica la migración `20261222000000_signature.sql` después de las anteriores. Agrega cuatro referencias inactivas sin modificar los productos ni pedidos anteriores. El peso inicial de cero indica que falta confirmación y se oculta en la ficha. El precio inicial proviene de la colección anterior y sirve de referencia.
2. En `products`, revisa `price_cop`, `weight_g` y la disponibilidad de cada vela antes de marcar `active`. Verifica los pesos del envío en `shipping.ts` si cambió el envase. Las referencias inactivas permiten consultar por WhatsApp y quedan excluidas del pago.
3. Configura las variables de Supabase, Bold y el dominio según `.env.example`. Verifica una compra de prueba antes del cambio en producción.

Los nombres, textos y fotos de Signature se leen de Supabase con respaldo editorial en `src/lib/signature.json`. Cada identificador corresponde a un símbolo de `public/signature`. Los precios se actualizan en la tienda cada 60 segundos y se consultan directamente en la base de datos antes de iniciar el pago.

## Pagos y envíos en Colombia

Bold admite tarjeta, PSE, Nequi y Daviplata.

| Archivo | Rol |
| --- | --- |
| `src/lib/payments.ts` | Firma de integridad, sesión de checkout, verificación de webhook |
| `src/app/api/checkout/route.ts` | Recalcula precios y envío en el servidor, firma el total |
| `src/app/api/bold/webhook/route.ts` | Eventos de pago con firma HMAC verificada; marca la orden pagada/rechazada |
| `src/lib/shipping.ts` | Zonas, tarifas, umbral de envío gratis, 33 departamentos |
| `src/lib/orders.ts` | Persistencia del pedido en Supabase (puente checkout → webhook) |
| `src/app/api/orders/[reference]/route.ts` | Estado del pedido, solo lectura, consumido por `/checkout/confirmacion` |


El servidor calcula el total a partir de las referencias, cantidades y destino del pedido. Configura el webhook de Bold en `/api/bold/webhook`. La confirmación consulta el estado persistido del pedido.

El envío gratuito aplica desde $150.000 COP. Las tarifas de Servientrega y las ciudades de cada departamento se configuran en `src/lib/shipping.ts`.
