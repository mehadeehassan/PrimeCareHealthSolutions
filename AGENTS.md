<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# PrimeCare Health Solutions frontend

Next.js 16 App Router, React 19, Tailwind 4, next-intl. Single package, npm (no workspaces/turbo). This app is only the frontend: the PrimeCare API is a separate backend running elsewhere (default `http://localhost:5000`).

## Commands

```bash
npm install
cp .env.example .env.local
npm run dev              # http://localhost:3000/en  (locale prefix always present)

npm run lint             # ESLint flat config; script takes no args, just `eslint`
npx tsc --noEmit         # typecheck — there is no `typecheck` script
npm run build            # Turbopack (Next 16 default)
npm run start
```

Verify order: `npm run lint` → `npx tsc --noEmit` → `npm run build`. All three pass on a clean tree.

- No test runner, no CI workflows, no Prettier, no Husky. Don't invent test commands.
- If `npm run build` fails because of Turbopack in a restricted sandbox, `next build --webpack` works (recorded in `docs/frontend-report.md`).
- Env vars are only `NEXT_PUBLIC_API_URL` (no trailing slash) and `NEXT_PUBLIC_SITE_URL`; both are inlined at build time.

## Next.js 16 things your training data will get wrong

- `src/proxy.ts` **is** the middleware file — `middleware.ts` is gone. It holds the next-intl locale matcher.
- `params` and `searchParams` are Promises: `const { locale } = await params`.
- Docs live in `node_modules/next/dist/docs/`; check them before adding routes, config, or file conventions.

## i18n (next-intl)

- Locales `en` / `bn`, `localePrefix: "always"` (`src/i18n/routing.ts`) — every URL is `/en/...` or `/bn/...`.
- Translation catalogs are stored in the Atlas `translations` collection. `src/i18n/request.ts` loads the selected locale from `/api/v1/translations/:locale` using the shared 60-second public cache; do not add local JSON or hardcoded runtime fallbacks.
- Add user-facing strings through the protected Admin Translation editor at `/admin/translations`; backend validation requires identical keys in English and Bangla and preserves ICU messages.
- Server components: `getTranslations({ locale, namespace })`; client components: `useTranslations("namespace")`.
- Backend fields are `LocalizedText` (`{ en, bn }`). Render with `pickLocalized()` from `src/lib/localized.ts` — never index `.en`/`.bn` directly. Date/currency/time helpers with Asia/Dhaka semantics live there too.

## Architecture

- `src/app/[locale]/(site)/` — public routes. `src/app/[locale]/admin/` — admin area (**not** a `(admin)` route group, contrary to the README's structure block).
- Admin CRUD is config-driven: `src/lib/admin-resources.ts` exports `RESOURCES`, a per-resource spec (endpoint, columns, fields, permissions, upload folder) consumed by `src/components/admin/ResourceList.tsx` / `ResourceForm.tsx`. Adding an admin resource = edit that config + add a route page under `admin/<resource>/page.tsx` + messages + a `PERMISSION_GROUPS` entry in `src/lib/permissions.ts`.
- `src/lib/api.ts` is the only network layer: `publicGet` (no auth, `no-store`), `adminGet`/`adminSend` (bearer token from localStorage key `primecare_admin_token`), `uploadImage`, `ApiError` (status + `details[]`). A 401 dispatches `primecare:unauthorized` for session expiry handling. Path alias `@/*` → `src/*`.
- `src/app/api/revalidate/route.ts` verifies the Admin bearer token with the backend before expiring the `primecare-public-content` cache tag.
- shadcn/ui via `components.json` (style `radix-nova`): new primitives go in `src/components/ui/`, theme tokens in `src/app/globals.css`. Tailwind 4 is CSS-first with **no** `tailwind.config.js` — it's loaded through the `@tailwindcss/turbopack` rule in `next.config.ts`; don't add a JS Tailwind config.

## Gotchas

- Public pages wrap API calls in `try/catch` and fall back to empty states, so a stopped backend renders an empty site rather than an error — don't mistake it for a frontend bug, and verify content changes against the real API.
- Admin permissions (`src/lib/permissions.ts`) only filter UI; authorization is enforced by the backend. Hiding a control is not access control.
- `docs/frontend-report.md` records known limitations of the admin (generic JSON resource editor, no specialized publish/archive flows).
