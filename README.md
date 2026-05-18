# La Voga — Website + Restaurant Management

This repo contains two deliverables:

| Path | Purpose |
|------|---------|
| **`website/`** | Public La Voga marketing site (static HTML) |
| **`src/`** + **`supabase/`** | Staff restaurant management app (Next.js + Supabase) |

## Preview deploy (frontend only — for owner/manager)

Deploy the **`website/`** folder only. **`demoMode: true`** is on by default: forms and “Book a Table” show a preview popup instead of submitting.

See **`website/DEPLOY.md`** for Vercel/Netlify steps and a sample email to send the link.

## Quick start — public website (local)

1. Open the **`website/`** folder (not the repo root).
2. Use **Live Server** in VS Code (root is set to `/website` in `.vscode/settings.json`) or any static host.
3. Edit **`website/js/site-config.js`** or run:

```bash
cp .env.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY
npm run sync:site-config
```

Forms save to Supabase when keys are set; otherwise they open the guest’s email app (`mailto:`).

**Deploy (Vercel):** New project → set **Root Directory** to `website` → deploy.

Replace **`uberEatsUrl`** in `site-config.js` (or `NEXT_PUBLIC_UBER_EATS_URL` in `.env.local`) with La Voga’s real Uber Eats store link.

## Quick start — staff app

1. Create a [Supabase](https://supabase.com) project.
2. In the SQL editor, run migrations in order:
   - `supabase/migrations/001_initial_schema.sql`
   - `supabase/migrations/002_rls_policies.sql`
   - `supabase/migrations/003_website_public_forms.sql`
   - `supabase/migrations/004_seed_la_voga.sql`
3. Copy `.env.example` → `.env.local` and add your Supabase URL + anon key.
4. Sync website config: `npm run sync:site-config`
5. Create Auth users in Supabase (Authentication → Users).
6. Link each user in SQL (replace UUIDs):

```sql
insert into employees (user_id, branch_id, full_name, role)
values (
  '<auth-user-uuid>',
  'a1111111-1111-1111-1111-111111111102',
  'Your Name',
  'manager'
);
```

Roles: `manager`, `receptionist`, `waiter`, `chef`.

7. Run the app:

```bash
npm install
npm run dev
```

Open [http://localhost:3000/login](http://localhost:3000/login).

**Website inbox:** Receptionist dashboard shows pending **contact** and **reservation requests** from the public site.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Next.js staff app |
| `npm run build` | Production build |
| `npm run test` | Vitest unit tests |
| `npm run sync:site-config` | Push `.env.local` Supabase keys → `website/js/site-config.js` |

## MVP checklist

- [x] Static site in `website/`
- [x] Forms → Supabase (with mailto fallback)
- [x] Seed data for La Voga Tsakane branch
- [x] Receptionist inbox for web submissions
- [ ] Deploy `website/` to production host + domain
- [ ] Deploy Next app (e.g. Vercel) + production Supabase
- [ ] Create staff Auth users + `employees` rows
- [ ] Set real Uber Eats store URL
