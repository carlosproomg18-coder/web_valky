# Valky — Tienda de cheats Valorant

Tienda completa con planes por duración, PayPal (tarjeta), panel admin, pedidos, email automático y verificación de licencias.

## Funciones incluidas

- Catálogo con imágenes y planes (3 días, 7 días, 1 mes…)
- PayPal Checkout (tarjeta)
- ID de pedido único por compra + email (Resend) → entrega manual en Discord
- Panel admin: productos y pedidos
- API verificar licencia: `POST /api/license/verify`
- Supabase opcional (producción) o JSON local (desarrollo)
- Discord, SEO, menú móvil, analytics Plausible

## Desarrollo local

```bash
npm install
cp .env.example .env.local
```

Edita `.env.local` (mínimo: `ADMIN_PASSWORD`, Stripe test).

```bash
npm run dev
```

- Tienda: http://localhost:3000  
- Admin: http://localhost:3000/admin  
- Pedidos: http://localhost:3000/admin/orders  

Los pedidos locales se guardan en `src/data/orders.json` (gitignored).

## Métodos de pago

| Tipo | Métodos | Config |
|------|---------|--------|
| **Tarjeta** | Visa, Mastercard, American Express | `PAYPAL_CLIENT_ID` + `PAYPAL_CLIENT_SECRET` |
| **Crypto** | USDT (TRC-20), Litecoin | `CRYPTO_USDT_TRC20_ADDRESS`, `CRYPTO_LTC_ADDRESS` |
| **Transferencia** | Binance, Nu | `TRANSFER_BINANCE_PAY_ID`, `TRANSFER_NU_CVU` |

Crypto y transferencias: el cliente paga → `/pago/[id]` → staff **Confirma pago** en Admin → Pedidos.

Desactivar tarjeta (PayPal): `NEXT_PUBLIC_ENABLE_PAYPAL=false`

## PayPal (opcional)

1. Crea una app de PayPal en https://developer.paypal.com  
2. En `.env.local` pon `PAYPAL_CLIENT_ID` y `PAYPAL_CLIENT_SECRET`  
3. Define `PAYPAL_MODE=sandbox` (o `live`)

## Email (Resend)

1. Cuenta en https://resend.com  
2. `RESEND_API_KEY` y `RESEND_FROM_EMAIL` en `.env.local`  

Tras cada pago se envía la licencia al email del cliente.

## Supabase (recomendado en producción)

1. Proyecto en https://supabase.com  
2. Ejecuta `supabase/schema.sql` en SQL Editor  
3. Storage → bucket `products` → **público**  
4. Variables en Vercel:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`

Sin Supabase, el catálogo usa `products.json` y los pedidos `orders.json` (solo funciona en local).

## Despliegue en Vercel

1. Sube el repo a GitHub  
2. Importa en Vercel  
3. Añade todas las variables de `.env.example`  
4. Dominio personalizado → `NEXT_PUBLIC_SITE_URL`  
5. No necesitas webhook para PayPal (redirect captura dentro de `/api/order`).  

## Entrega del cheat (flujo Discord)

1. Cliente paga → recibe **ID único** (ej. `VLKY-8F2A-91BC`) en `/exito` y email.
2. Cliente abre ticket en Discord y pega el ID.
3. Staff pega el ID en **Admin → Verificar ID** (`/admin/verificar`) y ve email, producto, plan, precio y vigencia.
4. Entregas el cheat manualmente en el ticket.

El ID **no se puede inventar**: solo existe si hay un pago real en tu base de datos.

## API verificar ID (opcional, para bots)

```http
POST /api/license/verify
{ "ticketId": "VLKY-8F2A-91BC" }
```

## Variables de entorno

| Variable | Uso |
|----------|-----|
| `NEXT_PUBLIC_SITE_URL` | URL pública |
| `NEXT_PUBLIC_DISCORD_URL` | Invitación Discord |
| `PAYPAL_CLIENT_ID` | Pagos (tarjeta) |
| `PAYPAL_CLIENT_SECRET` | Autenticación PayPal |
| `ADMIN_PASSWORD` | Panel admin |
| `RESEND_API_KEY` | Email licencia |
| `NEXT_PUBLIC_SUPABASE_URL` | DB producción |
| `SUPABASE_SERVICE_ROLE_KEY` | DB admin |
| `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` | Analytics |

## Estructura

- `/` — Landing  
- `/tienda` — Catálogo  
- `/producto/[slug]` — Compra con selector de plan  
- `/exito` — Licencia  
- `/admin` — Login  
- `/admin/dashboard` — Productos  
- `/admin/orders` — Ventas  
- `/api/checkout` — Crea orden PayPal (tarjeta)  
- `/api/order` — Captura PayPal y registra el pedido  
- `/api/license/verify` — Validar licencia  
