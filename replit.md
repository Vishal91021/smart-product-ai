# Smart Product Analyzer AI

An AI-powered full-stack web app for sellers that automatically generates product listings (name, category, description, confidence score) from uploaded images using Google Gemini Vision AI.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm --filter @workspace/smart-product-ai run dev` — run the frontend (dynamic port)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `GEMINI_API_KEY` — Google Gemini API key (get one free at https://aistudio.google.com/app/apikey)
- Auto-provisioned env: `CLERK_SECRET_KEY`, `CLERK_PUBLISHABLE_KEY`, `VITE_CLERK_PUBLISHABLE_KEY` — Clerk auth keys

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS, Wouter, shadcn/ui
- API: Express 5
- Auth: Clerk (Replit-managed)
- AI: Google Gemini 2.5 Flash (via @google/genai SDK, direct API key)
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/products.ts` — Drizzle schema for the products table
- `artifacts/api-server/src/routes/products/index.ts` — all product API routes (upload, list, get, update, delete, stats, categories)
- `artifacts/api-server/src/lib/geminiAnalyzer.ts` — Gemini Vision AI integration
- `artifacts/smart-product-ai/src/` — React frontend
- `artifacts/smart-product-ai/src/App.tsx` — app shell with Clerk auth wiring
- `artifacts/smart-product-ai/src/pages/` — all pages (home, dashboard, upload, products)
- Uploaded images stored in `artifacts/api-server/uploads/`

## Architecture decisions

- Image upload uses raw `fetch` with `FormData` (not generated hook) because Orval can't generate typed hooks for multipart/form-data with binary file uploads
- Gemini client uses the raw API key (`GEMINI_API_KEY`) rather than Replit AI Integrations, since the user provided their own key
- The OpenAPI spec describes `/upload` as accepting JSON (workaround for Orval's lack of `File` type in lib context) — the actual route uses `multer` for multipart handling
- Clerk auth is Replit-managed — no external Clerk dashboard needed; configure via the Auth pane
- Products table stores `userId` (nullable) so guest uploads and authenticated uploads both work

## Product

- Landing page with hero and feature list for unauthenticated visitors
- Sign up / sign in via Clerk (email + password, Google, GitHub, etc.)
- Dashboard: total products count, recent uploads (7 days), avg AI confidence, top categories, searchable product grid
- Upload page: drag-and-drop image → Gemini analyzes → shows product name, category, description, confidence score
- Product detail: full image view, inline editing, delete
- Products catalog: searchable and filterable by category

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- Always run `pnpm --filter @workspace/api-spec run codegen` after changing `openapi.yaml`
- The API server must be restarted after backend changes (`restart_workflow`)
- Multer stores files in `artifacts/api-server/uploads/` — this directory is created on first upload
- Gemini model used: `gemini-2.5-flash` (supports image input)
- `@clerk/shared` v2 does not export `publishableKeyFromHost` — use `@clerk/react/internal` on the frontend only; the server just calls `clerkMiddleware()` without that helper

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- See the `clerk-auth` skill for auth configuration details
