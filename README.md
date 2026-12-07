# ReStEase Frontend — React 19 + Vite + TypeScript

ReStEase is a funeral-management system. This directory is the **frontend**: a React 19 app built with Vite, TypeScript, React Router 7 (data router), Axios, Tailwind 4, and shadcn/ui (Base UI).

Dev URL: `http://localhost:5173`

The backend lives in `../backend/` and this app consumes its API through the `{ "data": { ... }, "message": "..." }` envelope returned by `App\Http\Controllers\ApiController`.

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Node.js | 18+ | Required |
| npm / yarn / pnpm | latest | Package manager |
| Backend running | — | `http://localhost:8000` (see `../backend/README.md`) |

---

## 1. Install Node dependencies

From the `frontend/` directory:

```bash
npm install
```

---

## 2. Create the environment file

```bash
cp .env.example .env
```

Edit `frontend/.env`:

```env
VITE_API_URL=http://localhost:8000

# Reverb (realtime notifications — optional)
VITE_REVERB_APP_KEY=your-reverb-app-key
VITE_REVERB_HOST=localhost
VITE_REVERB_PORT=8080
VITE_REVERB_SCHEME=http
```

`VITE_API_URL` must point to the running backend. The shared axios client (`src/lib/axios.ts`) reads it as `baseURL`, sends cookies (`withCredentials: true`), and includes the XSRF token (`withXSRFToken: true`). Image helpers build storage URLs as `{VITE_API_URL}/storage/<path>`.

> For local Reverb development, set `VITE_REVERB_SCHEME=http` so the browser connects over `ws://` rather than `wss://`.

---

## 3. Start the dev server

```bash
npm run dev                   # http://localhost:5173
```

---

## 4. Verify quality gates (run after any change)

```bash
npm run typecheck   # tsc --noEmit — run this first
npm run lint        # eslint .
npm run build       # tsc -b && vite build
npm run preview     # preview production build
```

---

## 5. Demo accounts (after seeding the backend)

All demo users use password **`123`**. Log in through the frontend, then the app sets the user's `active_role`:

| Role | Email | Active role |
|------|-------|-------------|
| Admin | `admin@gmail.com` | `admin` |
| HR Personnel | `hr@gmail.com` | `hr_personnel` |
| Frontdesk | `frontdesk@gmail.com` | `frontdesk` |
| Property Custodian | `pc@gmail.com` | `property_custodian` |
| Carpenter | `carpenter@gmail.com` | `carpenter` |
| Painter | `painter@gmail.com` | `painter` |
| Designer | `designer@gmail.com` | `designer` |
| Driver | `driver@gmail.com` | `driver` |
| Rider | `rider@gmail.com` | `rider` |
| Embalmer | `embalmer@gmail.com` | `embalmer` |

Each role has its own layout, sidebar, and route file under `src/pages/roles/<role>/` and `src/routes/role_routes/<role>Routes.tsx`. Admin re-exports HR/PC pages (e.g. `admin/employees/Index.tsx` is a 3-line re-export of the HR page).

---

## 6. API contract notes

- Frontend services return the whole envelope (`response.data`); route loaders unwrap a second `.data` (e.g. `response.data as SupplierPagination`).
- If you change a backend resource/field, update the matching `src/types/<feature>.type.ts` in the same task. Keep field names identical on both sides.
- Use `@/` imports and the shared `api` client from `@/lib/axios` (cookie auth — no interceptors, no token in JS).
- Fetch data in route loaders (exported from the page file) and refresh after mutations with `useRevalidator()`. Do not introduce react-query or a state library.
- Forms are hand-rolled controlled state (`useState` + `handleInput` + `handleSubmit`) with 422 errors mapped into local `errors`. No react-hook-form/zod.
- Remove debug leftovers (`console.log`) from finished code.

---

## 7. Common commands

All run from `frontend/`:

```bash
npm install                   # install Node dependencies
npm run dev                   # start Vite dev server on :5173
npm run typecheck             # tsc --noEmit
npm run lint                  # eslint .
npm run build                 # tsc -b && vite build
npm run preview               # preview production build
npm run format                # prettier --write
```

---

## 8. Troubleshooting

| Problem | Likely cause | Fix |
|---------|--------------|-----|
| API calls fail / cookies not sent | `SANCTUM_STATEFUL_DOMAINS` on backend missing frontend origin | Add `localhost:5173` / `127.0.0.1:5173` to `backend/.env` |
| 403 on role-gated routes | `EnsureRole` checks `active_role` | Call `POST /api/auth/switch-role` to a role listed on the route group |
| Reverb connection fails | `VITE_REVERB_*` not set or scheme mismatch | Set `VITE_REVERB_SCHEME=http` for local dev; backend `REVERB_SCHEME=http` |
| 422 with `{"errors": ...}` and no `message` | `CustomValidationException` thrown in controller | Map `errors` into local form error state |
| Type errors after backend field change | Frontend type out of sync | Update `src/types/<feature>.type.ts` to match the backend resource |
