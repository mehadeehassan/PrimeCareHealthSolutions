# PrimeCare Health Solutions frontend

Next.js App Router application for the PrimeCare public website and authenticated admin area. The frontend is a separate application from the API.

## Requirements and setup

- Node.js 20 or later
- npm

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000/en` (or `/bn`). The site expects the PrimeCare API to be running separately.

## Environment variables

| Variable | Purpose | Default |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | Base URL of the backend API, without a trailing slash | `http://localhost:5000` |
| `NEXT_PUBLIC_SITE_URL` | Canonical site origin used for metadata | `http://localhost:3000` |

## Commands

```bash
npm run dev       # Local development
npm run lint      # ESLint
npx tsc --noEmit  # Type check
npm run build     # Production build
npm run start     # Serve the production build
```

## Localization

`next-intl` serves English (`en`) and Bangla (`bn`) on localized routes. The request config loads catalogs from the public backend endpoint `/api/v1/translations/:locale`; Atlas stores both catalogs in the `translations` collection. There is no local JSON runtime fallback. The Admin editor at `/admin/translations` requires the `translations.view` and `translations.update` permissions. Public catalog fetches use the shared 60-second cache tag, and successful Admin content updates request authenticated cache invalidation. Routing is configured in `src/i18n/routing.ts`.

## API and authentication

`src/lib/api.ts` contains the shared fetch client, typed errors, token handling, and image upload helper. Public pages use `/api/v1` public endpoints. The admin uses `/api/v1/admin` endpoints and the backend's Better Auth email sign-in endpoint. Admin access requires a valid backend session and permission; hiding an item in the UI does not replace backend authorization.

The admin resource editor expects JSON shaped like the backend resource and sends POST, PATCH, and DELETE requests to the matching admin resource endpoint. Verify the endpoint contract against the deployed API before using it for content changes.

## Project structure

```text
src/app/[locale]/(site)       Public localized routes
src/app/[locale]/admin        Admin login, dashboard, and management routes
src/components/public         Public site components
src/components/admin          Admin shell and navigation
src/components/ui             shadcn/ui primitives
src/components/shared         Shared layout, status, and image components
src/i18n                      next-intl routing and request config
src/lib                       API client, types, permissions, formatting
MongoDB Atlas                  English and Bangla translation catalogs
```
# PrimeCareHealthSolutions
