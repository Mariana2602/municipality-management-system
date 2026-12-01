# Contexto del Proyecto - SIS San Diego

## Descripción General

**SIS San Diego** es un Sistema de Información Social diseñado para la gestión de ciudadanos, comunidades, campañas sociales y mascotas. El sistema permite registrar y administrar información de los ciudadanos de San Diego, sus comunidades, campañas sociales en las que participan, y el registro de mascotas.

## Stack Tecnológico

| Componente | Tecnología |
|------------|------------|
| Framework | Next.js 16 (App Router) |
| Frontend | React 19 + TailwindCSS 4 |
| ORM | Prisma 7 con adaptador PostgreSQL |
| Autenticación | NextAuth.js (Credentials Provider) |
| Validación | Zod |
| Encriptación | bcrypt |
| Gráficos | Recharts |
| Generación PDF | jsPDF + jspdf-autotable |
| Exportación Excel | xlsx |

## Arquitectura del Proyecto

```
app/
├── api/                    # API Routes (Backend REST)
│   ├── auth/[...nextauth]/ # Autenticación NextAuth
│   ├── campaign/           # CRUD Campañas
│   ├── citizen/            # CRUD Ciudadanos
│   ├── community/          # CRUD Comunidades
│   ├── location/           # CRUD Ubicaciones
│   ├── pet/                # CRUD Mascotas
│   ├── service/            # CRUD Servicios
│   ├── role/               # CRUD Roles
│   ├── users/              # CRUD Usuarios
│   ├── citizen_campaign/   # Participación en campañas
│   └── campaign_service/   # Servicios por campaña
├── components/             # Componentes React
│   ├── charts/             # Gráficos (AgeChart, GenderChart, etc.)
│   ├── citizen/            # Componentes específicos de ciudadanos
│   ├── dashboard/          # Header, Sidebar, SidebarMenu
│   ├── details/            # Vistas de detalle por entidad
│   ├── forms/              # Formularios con react-hook-form
│   ├── modals/             # Modales de confirmación
│   └── ui/                 # Componentes UI reutilizables
├── dashboard/              # Páginas del dashboard
│   ├── page.tsx           # Dashboard principal
│   ├── layout.tsx         # Layout protegido
│   └── [entity]/page.tsx  # Páginas por entidad
├── generated/prisma/       # Cliente Prisma autogenerado
└── lib/
    ├── db.ts              # Instancia de PrismaClient
    ├── pdfGenerator.ts    # Generación de reportes PDF
    ├── schemas/validations.ts # Esquemas Zod para validación
    └── analytics/         # Lógica de análisis de datos

prisma/
├── schema.prisma          # Esquema de la base de datos
└── seed.ts                # Datos iniciales

middleware.ts              # Protección de rutas por autenticación y roles
```

## Modelo de Datos

### Entidades Principales

```
User ──(role_id)──▶ role
  │
  ├── created_by ──▶ User (autoreferencia)
  └── updated_by ──▶ User (autoreferencia)

citizen ──(id_community)──▶ community
  │
  ├── pets[] ──────────────▶ pet (1:N)
  └── citizen_campaign[] ──▶ campaign (M:N)

campaign
  ├── community_id ────────▶ community
  ├── campaign_service[] ───▶ service (M:N)
  └── citizen_campaign[] ───▶ citizen (M:N)

community ──(location_id)──▶ location
  ├── citizen[] ───────────▶ citizen (1:N)
  └── campaign[] ───────────▶ campaign (1:N)
```

### Campos Importantes

- **User**: user_id, email, password (bcrypt), role_id, is_active
- **citizen**: citizen_id, dni (único), vip, promoter_name
- **campaign**: campaign_id, campaign_name, community_id
- **pet**: pet_id, species, is_missing, qr_card
- **location**: latitude, longitude, polygon_data (JSON)

## Autenticación y Autorización

### Flujo de Autenticación

1. Login con email/password en `/api/auth/[...nextauth]`
2. Búsqueda de usuario en base de datos con Prisma
3. Verificación de contraseña con bcrypt
4. Generación de JWT con `role_id` y `role_name`
5. Sesión gestionada por NextAuth.js

### Middleware de Protección (`middleware.ts`)

Rutas protegidas por autenticación:
- `/dashboard/*`
- `/` (raíz)
- `/api/users/*`
- `/api/role/*`
- `/api/citizen/bulk`

Rutas restringidas solo para administradores:
- `/dashboard/users`
- `/dashboard/role`
- `/api/users`
- `/api/role`
- `/api/citizen/bulk`

### Roles del Sistema

El sistema usa `role_id` para control de acceso:
- `role_id = 1` o `role_name = "administrador"` → Acceso total
- Otros roles → Acceso limitado (sin gestión de usuarios/roles)

## API Routes - Convenciones

### Patrón REST Estándar

| Endpoint | Método | Descripción |
|----------|--------|-------------|
| `/api/[entity]` | GET | Listar con filtros query params |
| `/api/[entity]` | POST | Crear nuevo registro |
| `/api/[entity]/[id]` | GET | Obtener por ID |
| `/api/[entity]/[id]` | PUT | Actualizar registro |
| `/api/[entity]/[id]` | DELETE | Eliminar registro |
| `/api/[entity]/bulk` | POST | Crear múltiples registros |

### Validación de Datos

Todos los endpoints de creación/actualización usan validación Zod:

```typescript
import { CitizenSchema } from "@/app/lib/schemas/validations"

const validatedData = CitizenSchema.parse(body) // Lanza ZodError si falla
```

### Respuestas de Error

```typescript
// Error de validación (Zod)
{ error: "Validación fallida", issues: [...] } // Status 400

// Error de conflicto (duplicado)
{ error: "Conflicto de datos únicos", code: "P2002" } // Status 409

// Error de autorización
{ error: "No autorizado" } // Status 401
{ error: "Prohibido" } // Status 403
```

## Convenciones de Código

### Nomenclatura

- **Archivos**: kebab-case (`citizen-form.tsx`, `campaign-route.ts`)
- **Componentes**: PascalCase (`CitizenForm`, `CampaignCard`)
- **Funciones**: camelCase (`getCitizens`, `createUser`)
- **Constantes**: UPPER_SNAKE_CASE (`USER_ROLES`, `API_BASE_URL`)
- **Modelos Prisma**: snake_case en DB, camelCase en TypeScript

### Importaciones

Orden preferido:
1. Imports de React/Next
2. Imports de librerías externas
3. Imports internos con alias `@/`
4. Imports relativos

```typescript
import { useState } from 'react'
import { NextResponse } from 'next/server'
import { Prisma } from '@/app/generated/prisma/client'
import { prisma } from '@/app/lib/db'
import { CitizenSchema } from '@/app/lib/schemas/validations'
```

### Manejo de Errores

```typescript
try {
  const result = await prisma.entity.create({ ... })
  return NextResponse.json(result, { status: 201 })
} catch (error) {
  if (error instanceof z.ZodError) {
    return NextResponse.json({ error: "Validación fallida", issues: error.issues }, { status: 400 })
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Manejar errores específicos de Prisma
  }
  return NextResponse.json({ error: "Error interno" }, { status: 500 })
}
```

## Variables de Entorno Requeridas

```env
DATABASE_URL="postgresql://user:password@host:port/database"
NEXTAUTH_SECRET="tu-secreto-jwt"
NEXTAUTH_URL="http://localhost:3000"
```

## Comandos Importantes

```bash
# Desarrollo
npm run dev          # Servidor de desarrollo

# Base de datos
npx prisma generate  # Generar cliente Prisma
npx prisma migrate dev --name nombre # Crear migración
npx prisma studio    # Abrir Prisma Studio

# Producción
npm run build        # Build de producción
npm run start        # Servidor de producción
```

## Consideraciones de Seguridad

1. **Contraseñas**: Encriptadas con bcrypt (10 salt rounds)
2. **Validación**: Todos los inputs validados con Zod
3. **SQL Injection**: Previsto por Prisma ORM
4. **Autenticación**: JWT con NextAuth.js
5. **Autorización**: Middleware verifica roles en cada petición
6. **Rutas Protegidas**: Verificar middleware.ts para rutas sensibles

## Extensibilidad

Para agregar una nueva entidad:

1. Crear modelo en `prisma/schema.prisma`
2. Ejecutar `npx prisma generate`
3. Crear schema Zod en `app/lib/schemas/validations.ts`
4. Crear API routes en `app/api/[entity]/route.ts`
5. Crear componente de formulario en `app/components/forms/`
6. Crear componente de detalle en `app/components/details/`
7. Crear página en `app/dashboard/[entity]/page.tsx`
8. Agregar item al sidebar en `app/lib/constants/SidebarItems.ts`

## Notas Adicionales

- El sistema usa **Server Actions** en algunos componentes (`'use server'`)
- Los gráficos del dashboard usan **Recharts**
- La exportación a PDF usa **jsPDF** con **jspdf-autotable**
- Los campos `created_by` y `updated_by` están hardcodeados en algunos endpoints (requiere corrección para usar el ID del usuario autenticado)