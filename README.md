# EHS Platform

Internal EHS management platform for US Compliance LLC. Replaces the Donesafe-based "EHS Gateway."

**Status:** Phase 1 MVP — Site Inspection + SAIL module only. Not production-ready. Single-pilot scope.

---

## What's in here (phase 1)

- Next.js 15 App Router + TypeScript + Tailwind v4
- Supabase (Postgres + Auth + Row-Level Security)
- Multi-tenant schema (organizations, sites, inspections, SAIL items, attachments)
- USC advisor workflow: create client → create site → start inspection → fill report sections → add SAIL items → finalize
- Portfolio views: all inspections, all open SAIL items across clients

## What's NOT in here yet (phase 2+)

- Document Vault (upload, classification, search)
- SDS Manager
- LMS
- Client-facing portal (clients can log in but there's no tailored UI yet)
- Native mobile app / offline inspections
- PDF report generation
- Migration tooling from Donesafe
- AI features (doc classification, regulatory intel, etc.)

---

## Getting started (local dev)

### 1. Create a Supabase project

Go to https://supabase.com → New project. Copy:

- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `anon` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` (keep server-only)

### 2. Configure env

```bash
cp .env.example .env.local
# edit .env.local with the values from above
```

### 3. Run the schema migration

Open Supabase Studio → SQL Editor, paste the contents of
`supabase/migrations/0001_initial_schema.sql`, and run it. (Later we'll wire
up the Supabase CLI for automated migrations.)

### 4. Create your first user

In Supabase Studio → Authentication → Users → "Add user" (use your email).
Then in SQL Editor:

```sql
insert into profiles (id, email, full_name, role)
values ('<auth user id>', '<your email>', 'Your Name', 'usc_admin');
```

### 5. Run it

```bash
npm run dev
```

Open http://localhost:3000. Sign in with the user you created.

---

## Project structure

```
src/
  app/
    login/                    # auth
    dashboard/                # authenticated shell
      clients/                # client orgs list + detail + site pages
      inspections/            # list + edit pages
      sail/                   # portfolio SAIL view
  lib/
    supabase/                 # browser + server + middleware clients
    types/database.ts         # typed row shapes (generate via supabase CLI later)
    utils.ts
  middleware.ts               # redirects unauth'd users to /login
supabase/
  migrations/                 # SQL migrations — run in order
```

## Next up

1. **Generate DB types** via `npx supabase gen types typescript --linked` once the Supabase CLI is wired up.
2. **File attachments** — Supabase Storage bucket + upload flow for inspection photos.
3. **PDF report generation** — match the existing H&S Site Visit Report format.
4. **Client portal split** — read-only views for client admins so they can see their SAIL items.
5. **SAIL carry-forward** — when starting a new inspection, pre-populate open SAIL items from prior visits.
6. **Document Vault** — storage + RBAC + classification (phase 2 starts here).
