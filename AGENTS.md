<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Gatistwam project rules

- **Stack:** Next.js App Router, TypeScript strict, Tailwind 4 (tokens in `src/app/globals.css`), shadcn/ui with Radix, Lucide icons, pnpm only. Ask before adding any dependency.
- **Brand:** Gatistwam. Use Tailwind token classes (`bg-primary`, `text-muted-foreground`, etc.). Never hard-code hex colours in components.
- **Components:** Small, typed, accessible (labels, visible focus ring, 44px minimum tap targets, correct ARIA for drawers, menus, and dialogs). Mobile-first.
- **Structure:** `src/components/ui` (base), `src/components/shop` (product-related), `src/components/layout` (header, footer, floating buttons), `src/components/sections` (home page blocks); `src/lib` for utilities; `src/hooks` for hooks.
- **Security:** Validate all input with Zod on the server; never trust client-sent prices; secrets only in `.env.local`; only `NEXT_PUBLIC_` variables reach the browser; server-only code never imported into client components.
- **Secrets:** Never read, print, or commit secrets or `.env` files.
- **Workflow:** Before finishing any task, run `pnpm lint` and `pnpm exec tsc --noEmit`. Never run `git push` or `pnpm build` (the developer does both). Do not run destructive commands (`rm -rf`, `git reset --hard`, force flags) without asking.
- **Reporting:** Finish each task with files changed, versions installed, warnings, lint/typecheck results, and any decision made on the developer's behalf.
- **shadcn:** After every `shadcn add`, change any `from "cn"` imports to `@/lib/utils`, then run `pnpm remove cn` if that package was re-added. Do not add `next-themes` (the site is light-only).

