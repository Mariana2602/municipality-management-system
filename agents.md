# San Diego SIS - Agent Guide

## Commands
```bash
pnpm dev      # Start dev server (http://localhost:3000)
pnpm build    # Production build
pnpm lint     # ESLint
npx prisma studio        # Open Prisma Studio
npx prisma generate     # Regenerate Prisma client only
npx prisma db push      # Push schema to DB without migrations
```

**Important:** `pnpm install` runs `postinstall: prisma generate` automatically. After schema changes, regenerate manually if needed. Always use `pnpm`, never `npm`.

## What Requires Code/Client Regeneration

Prisma generates its client to `app/generated/prisma/` (configured in `prisma/schema.prisma`). Run `npx prisma generate` after any schema change. The `postinstall` script handles this on `pnpm install`.

## Key Quirks

- **Prisma v7** uses `provider = "prisma-client"` (not `prisma-client-js`). The client uses the `@prisma/adapter-pg` driver adapter pattern in `app/lib/db.ts`.
- **API routes must set `export const runtime = "nodejs"`** - required because the Prisma adapter is Node.js-only (serverless compatible).
- **Root redirects to `/dashboard`** via `next.config.ts`.
- **Zod v4** syntax differences: `z.email()` instead of `z.string().email()`.
- **Next.js 16 + React 19** - latest stable versions.
- **NextAuth v4** - credentials provider with bcrypt. Session includes `role_id` and `role_name`.

## Database Schema

### Models
- `User` - System users with roles (self-referential created_by/updated_by)
- `citizen` - Citizen records with personal info, location, promoter (vip flag auto-set from promoter)
- `pet` - Pet records linked to citizens
- `community` - Community/sector info (links to location)
- `location` - Geographic locations with coordinates (supports polygon_data for GeoJSON)
- `event` - Event/jornada with name, date, description (DB table: `campaign` via @@map)
- `service` - Available services with promoter_name
- `event_service` - Many-to-many event-service (composite PK: `[event_id, service_id]`, DB table: `campaign_service`)
- `citizen_event` - Many-to-many citizen-event participation (composite PK: `[citizen_id, event_id]`, DB table: `citizen_campaign`)
- `citizen_service_participation` - Citizen participation in specific services at events (composite PK: `[citizen_id, event_id, service_id]`)

### Key Relationships
- Citizen → Community (optional)
- Citizen → Pets (one-to-many)
- Citizen → CitizenServiceParticipation → Event + Service (many-to-many, with participation_date)
- Citizen → CitizenEvent → Event (many-to-many, legacy)
- Event → Community (optional)
- Community → Location (optional)

## API Conventions

- All routes export `runtime = "nodejs"`
- GET returns transformed array/json
- POST creates and returns record with `201`
- PUT/PATCH updates and returns record
- DELETE returns `204`
- Handle `Prisma.PrismaClientKnownRequestError` with `P2002` for unique constraint (409) and `P2003` for FK violations (400)

## Naming Conventions
- **DB tables**: snake_case (`citizen`, `campaign_service`)
- **Prisma models**: PascalCase (`citizen`, `CampaignService`)
- **Components**: PascalCase (`CitizenForm.tsx`)
- **Utilities**: camelCase (`citizenAnalytics.ts`)

## Auth / Auth Options
- `app/api/auth/[...nextauth]/route.ts` exports `authOptions`
- Session JWT callback injects `role_id` and `role_name`
- Sign-in page: `/login`

## Project Structure

### Pages (`app/dashboard/`)
| Route | Description |
|-------|-------------|
| `/dashboard` | Main dashboard (charts, stats) |
| `/dashboard/vip` | VIP citizen dashboard |
| `/dashboard/citizen` | Citizen CRUD list |
| `/dashboard/citizen/[id]` | Citizen details (includes service participation CRUD + frequency chart) |
| `/dashboard/promoters` | Promoter dashboard |
| `/dashboard/community` | Community/sector management |
| `/dashboard/users` | User management |
| `/dashboard/role` | Role management |
| `/dashboard/location` | Location management |
| `/dashboard/pet` | Pet management |
| `/dashboard/event` | Event management |
| `/dashboard/service` | Service management |

### API Routes (`app/api/`)
- `/api/citizen` + `/api/citizen/[id]` + `/api/citizen/[id]/participation` + `/api/citizen/bulk`
- `/api/community` + `/api/community/[id]` + `/api/community/bulk`
- `/api/pet` + `/api/pet/[id]` + `/api/pet/bulk`
- `/api/event` + `/api/event/[id]` + `/api/event/bulk`
- `/api/event/[id]/service` + `/api/event/[id]/service/[service_id]`
- `/api/service` + `/api/service/[id]` + `/api/service/bulk`
- `/api/location` + `/api/location/[id]` + `/api/location/bulk`
- `/api/users` + `/api/users/[id]`
- `/api/role` + `/api/role/[id]`
- `/api/citizen_campaign` (legacy, uses citizen_event model)
- `/api/campaign_service` (legacy, uses event_service model)
- `/api/auth/[...nextauth]`

### Key Directories
- `app/components/forms/` - React Hook Form + Zod validated forms
- `app/components/details/` - Detail view components
- `app/components/charts/` - Recharts chart components
- `app/components/ui/` - Shadcn-like UI primitives
- `app/components/modals/` - Modal components
- `app/components/dashboard/` - Sidebar, Header layout
- `app/lib/schemas/validations.ts` - All Zod schemas (v4 syntax)
- `app/lib/analytics/` - Analytics functions
- `app/lib/pdfGenerator.ts` - jspdf PDF generation
- `app/generated/prisma/` - Prisma generated client output

## Environment Variables
```
DATABASE_URL        # PostgreSQL connection string (Neon)
NEXTAUTH_URL         # http://localhost:3000
NEXTAUTH_SECRET      # NextAuth secret
```

## Adding a New CRUD Resource
1. Add model to `prisma/schema.prisma`
2. Run `npx prisma generate`
3. Add Zod schema to `app/lib/schemas/validations.ts`
4. Create API route in `app/api/[resource]/route.ts` + `app/api/[resource]/[id]/route.ts`
5. Create form component in `app/components/forms/[Resource]Form.tsx`
6. Add list/detail page components
7. Add navigation entry to `app/lib/constants/SidebarItems.ts`
