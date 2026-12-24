# Gatistwam

Handmade eco-friendly bags storefront built with Next.js, TypeScript, and Tailwind CSS.

## Prerequisites

- Node.js LTS (see `.nvmrc`; `>=24`)
- pnpm

## Commands

```bash
pnpm install
pnpm dev
pnpm lint
pnpm build
```

## Scripts

- `pnpm dev` — start the development server
- `pnpm lint` — run ESLint
- `pnpm typecheck` — run TypeScript type checking (`tsc --noEmit`)
- `pnpm test` — run unit tests with Vitest
- `pnpm build` — create a production build

## Deployment (Cloudflare)

- The site is deployed with **Cloudflare Workers Builds** (OpenNext).
- **Deploy command:** `pnpm run deploy`
- **Never build on Windows** — builds run on Cloudflare's Linux servers.
- **Required build variables:**
  - `NEXT_PUBLIC_SITE_URL` — full `https://` origin with no trailing slash (for example, `https://your-domain.com`)
- **Optional build variables:**
  - `NEXT_PUBLIC_WHATSAPP_NUMBER` — digits only, including country code (no `+` sign)
- Public environment variables are baked in at build time, so changing any of them requires a new build.
- **Cache Components** (`cacheComponents` / `partialPrefetching`) is intentionally disabled in `next.config.ts` until the OpenNext Cloudflare adapter fully supports it.
