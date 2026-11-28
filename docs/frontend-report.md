# PrimeCare frontend implementation report

## Implemented

- Localized public homepage, doctor listing and detail, test listing and detail, department listing and detail, service listing and detail, about, contact, FAQs, gallery, and CMS page routes.
- Responsive public navigation, footer, language switcher, doctor/test/service cards, gallery and contact form components.
- Admin sign-in against the configured backend, session refresh and expiration handling, permission filtered navigation, responsive admin shell, live dashboard, and generic list/search/create/edit/delete screens for backend resources.
- Shared API request handling, locale-aware content helpers, image fallback, status, loading and error UI.

## Admin routes

`/[locale]/admin/login`, `/admin`, `/admin/doctors`, `/admin/tests`, `/admin/categories`, `/admin/departments`, `/admin/services`, `/admin/homepage`, `/admin/pages`, `/admin/gallery`, `/admin/messages`, `/admin/faqs`, `/admin/testimonials`, `/admin/settings`, `/admin/users`, `/admin/roles`, and `/admin/activity-logs`.

## Localization

English and Bangla routing and message catalogs are configured with `next-intl`. The language selector is available in public and admin navigation. Newly introduced general public section headings are translated at the route level.

## API integration

The frontend reads the backend base URL from `NEXT_PUBLIC_API_URL`. Public pages use public endpoints; admin requests use bearer/session auth and `/api/v1/admin` routes. A backend was not available in this workspace, so live endpoint compatibility and authentication behavior could not be exercised. Generic admin CRUD expects JSON resource contracts and POST/PATCH/DELETE routes.

## Testing and responsive checks

ESLint, TypeScript, and the webpack production build completed successfully. The default Turbopack build was attempted but its CSS worker hit an environment process restriction. No browser-based desktop, tablet, or mobile session and no connected API were available for end-to-end checks.

## Known issues and incomplete features

- Admin forms are a JSON resource editor rather than field-specific forms, so they are suitable for API-shaped records but not a polished content editing workflow.
- Upload, homepage section ordering, schedules, message status workflow, archive/publish shortcuts, and user-role actions are not specialized; only operations supported by the generic endpoint editor are exposed.
- The contact page provides centre address and maps link; phone and email actions only appear when backend settings provide them elsewhere on the site.
- Confirm the API route and payload conventions against the backend before operating admin CRUD.

## Run

```bash
npm install
cp .env.example .env.local
npm run dev
```
