# Guía de Colaboración - SIS San Diego

¡Bienvenido/a al proyecto SIS San Diego! Esta guía te ayudará a configurar tu entorno y contribuir de manera efectiva.

## Tabla de Contenidos

1. [Configuración Inicial](#configuración-inicial)
2. [Estructura del Proyecto](#estructura-del-proyecto)
3. [Convenciones de Código](#convenciones-de-código)
4. [Flujo de Trabajo con Git](#flujo-de-trabajo-con-git)
5. [Guías por Componente](#guías-por-componente)
6. [Testing y Calidad](#testing-y-calidad)
7. [Solución de Problemas](#solución-de-problemas)

---

## Configuración Inicial

### Requisitos Previos

- Node.js 18.x o superior
- PostgreSQL 14.x o superior
- npm, yarn, pnpm o bun
- Git

### Instalación

1. **Clonar el repositorio**
   ```bash
   git clone <url-del-repositorio>
   cd sis_san_diego
   ```

2. **Instalar dependencias**
   ```bash
   npm install
   ```

3. **Configurar variables de entorno**
   ```bash
   cp env.example.txt .env
   ```

   Edita `.env` con tus credenciales:
   ```env
   DATABASE_URL="postgresql://usuario:password@localhost:5432/sis_san_diego"
   NEXTAUTH_SECRET="genera-un-secreto-seguro"
   NEXTAUTH_URL="http://localhost:3000"
   ```

4. **Generar cliente Prisma y ejecutar migraciones**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   ```

5. **Ejecutar el servidor de desarrollo**
   ```bash
   npm run dev
   ```

   La aplicación estará disponible en `http://localhost:3000`

---

## Estructura del Proyecto

```
sis_san_diego/
├── app/
│   ├── api/                    # API Routes (Backend)
│   │   ├── auth/               # Autenticación
│   │   ├── campaign/           # Endpoints de campañas
│   │   ├── citizen/           # Endpoints de ciudadanos
│   │   ├── community/         # Endpoints de comunidades
│   │   ├── location/          # Endpoints de ubicaciones
│   │   ├── pet/               # Endpoints de mascotas
│   │   ├── service/           # Endpoints de servicios
│   │   ├── role/              # Endpoints de roles
│   │   └── users/             # Endpoints de usuarios
│   │
│   ├── components/             # Componentes React
│   │   ├── charts/            # Gráficos (Recharts)
│   │   ├── citizen/           # Componentes de ciudadanos
│   │   ├── dashboard/         # Layout y navegación
│   │   ├── details/           # Vistas de detalle
│   │   ├── forms/             # Formularios
│   │   ├── modals/            # Modales
│   │   └── ui/                # Componentes UI base
│   │
│   ├── dashboard/              # Páginas del dashboard
│   │   ├── page.tsx           # Dashboard principal
│   │   ├── layout.tsx         # Layout protegido
│   │   └── [entidad]/page.tsx # Páginas por entidad
│   │
│   ├── lib/                    # Utilidades y configuración
│   │   ├── db.ts              # Cliente Prisma
│   │   ├── pdfGenerator.ts    # Generador de PDFs
│   │   └── schemas/           # Validaciones Zod
│   │
│   └── generated/prisma/       # Código autogenerado
│
├── prisma/
│   ├── schema.prisma          # Esquema de BD
│   └── seed.ts               # Datos iniciales
│
├── public/                     # Archivos estáticos
├── middleware.ts              # Middleware de auth
└── package.json
```

---

## Convenciones de Código

### Nomenclatura

| Tipo | Convención | Ejemplo |
|------|------------|---------|
| Archivos componentes | PascalCase | `CitizenForm.tsx` |
| Archivos de API/rutas | kebab-case | `citizen-route.ts` |
| Componentes React | PascalCase | `CitizenTable` |
| Funciones | camelCase | `getUsers`, `createCitizen` |
| Constantes | UPPER_SNAKE_CASE | `API_BASE_URL` |
| Variables en DB | snake_case | `citizen_id`, `created_at` |

### Orden de Imports

```typescript
// 1. React y Next
import { useState, useEffect } from 'react'
import { NextResponse } from 'next/server'

// 2. Librerías externas
import { z } from 'zod'
import { useForm } from 'react-hook-form'

// 3. Imports internos con alias
import { prisma } from '@/app/lib/db'
import { CitizenSchema } from '@/app/lib/schemas/validations'

// 4. Imports relativos
import { CitizenCard } from './CitizenCard'
```

### Estructura de Componentes

```typescript
// Componente funcional típico
'use client' // Solo si usa hooks del cliente

import { useState } from 'react'

interface Props {
  // Props tipadas
}

export function MiComponente({ prop }: Props) {
  // 1. Hooks
  const [state, setState] = useState()

  // 2. Efectos
  useEffect(() => { }, [])

  // 3. Funciones manejadoras
  const handleClick = () => { }

  // 4. Render
  return (
    <div>
      {/* JSX */}
    </div>
  )
}
```

### Estructura de API Routes

```typescript
import { Prisma } from '@/app/generated/prisma/client'
import { prisma } from '@/app/lib/db'
import { NextResponse } from 'next/server'
import { EntitySchema } from '@/app/lib/schemas/validations'

// GET - Listar
export async function GET(request: Request) {
  try {
    const entities = await prisma.entity.findMany({ ... })
    return NextResponse.json(entities)
  } catch (error) {
    return NextResponse.json({ error: 'Error' }, { status: 500 })
  }
}

// POST - Crear
export async function POST(request: Request) {
  try {
    const body = await request.json()
    const validated = EntitySchema.parse(body)
    const entity = await prisma.entity.create({ data: validated })
    return NextResponse.json(entity, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Validación fallida' }, { status: 400 })
    }
    return NextResponse.json({ error: 'Error interno' }, { status: 500 })
  }
}
```

---

## Flujo de Trabajo con Git

### Ramas

- `main` - Rama principal de producción
- `develop` - Rama de desarrollo (si existe)
- `feature/nombre-feature` - Para nuevas funcionalidades
- `fix/nombre-bug` - Para correcciones
- `refactor/nombre` - Para refactorizaciones

### Proceso para Contribuir

1. **Crear una rama desde main**
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feature/mi-nueva-funcionalidad
   ```

2. **Hacer cambios y commits**
   ```bash
   git add .
   git commit -m "feat: agregar funcionalidad X"
   ```

3. **Mensajes de Commit (Conventional Commits)**
   ```
   feat: nueva funcionalidad
   fix: corrección de bug
   docs: documentación
   style: formato (no afecta lógica)
   refactor: refactorización
   test: tests
   chore: mantenimiento
   ```

4. **Push y crear Pull Request**
   ```bash
   git push origin feature/mi-nueva-funcionalidad
   ```

### Reglas de Commits

- Usa español para mensajes
- Sé descriptivo pero conciso
- Un commit = un cambio lógico
- No incluir `node_modules` ni `.env`

---

## Guías por Componente

### Agregar Nueva Entidad

1. **Modelo Prisma** (`prisma/schema.prisma`)
   ```prisma
   model nueva_entidad {
     id          Int       @id @default(autoincrement())
     nombre      String    @db.VarChar(100)
     created_at  DateTime? @default(now())
     @@map("nueva_entidad")
   }
   ```

2. **Migración**
   ```bash
   npx prisma migrate dev --name add_nueva_entidad
   ```

3. **Validación Zod** (`app/lib/schemas/validations.ts`)
   ```typescript
   export const NuevaEntidadSchema = z.object({
     nombre: z.string().min(3),
   })
   ```

4. **API Route** (`app/api/nueva_entidad/route.ts`)
   - GET, POST, PUT, DELETE según necesidad

5. **Componentes**
   - Formulario: `app/components/forms/NuevaEntidadForm.tsx`
   - Detalle: `app/components/details/NuevaEntidadDetails.tsx`

6. **Página** (`app/dashboard/nueva_entidad/page.tsx`)

7. **Sidebar** (`app/lib/constants/SidebarItems.ts`)
   ```typescript
   { name: 'Nueva Entidad', href: '/dashboard/nueva_entidad', icon: IconComponent }
   ```

### Trabajar con Formularios

El proyecto usa `react-hook-form` con validación Zod:

```typescript
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolver/zod'
import { EntitySchema } from '@/app/lib/schemas/validations'

const { register, handleSubmit, formState: { errors } } = useForm({
  resolver: zodResolver(EntitySchema)
})

const onSubmit = (data) => {
  // Enviar al API
}
```

### Trabajar con Gráficos

Usar Recharts:

```typescript
import { BarChart, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

<ResponsiveContainer width="100%" height={300}>
  <BarChart data={data}>
    <XAxis dataKey="name" />
    <YAxis />
    <Tooltip />
    <Bar dataKey="value" fill="#8884d8" />
  </BarChart>
</ResponsiveContainer>
```

---

## Testing y Calidad

### Ejecutar Linter

```bash
npm run lint
```

### Verificar Tipos

```bash
npx tsc --noEmit
```

### Build de Producción

```bash
npm run build
```

### Verificar antes de Commit

- [ ] El código compila sin errores
- [ ] `npm run lint` no muestra errores
- [ ] La funcionalidad funciona en desarrollo
- [ ] No hay credenciales hardcodeadas

---

## Solución de Problemas

### Error: "Prisma Client not generated"

```bash
npx prisma generate
```

### Error: "Database connection failed"

1. Verificar que PostgreSQL está corriendo
2. Verificar `DATABASE_URL` en `.env`
3. Verificar que la base de datos existe:
   ```sql
   CREATE DATABASE sis_san_diego;
   ```

### Error: "Module not found"

```bash
rm -rf node_modules
npm install
```

### Error: "NextAuth session not working"

1. Verificar `NEXTAUTH_SECRET` y `NEXTAUTH_URL` en `.env`
2. Limpiar cookies del navegador
3. Regenerar el secreto:
   ```bash
   openssl rand -base64 32
   ```

### Error: "Prisma migration failed"

```bash
npx prisma migrate reset  # ⚠️ Elimina todos los datos
```

---

## Recursos Útiles

- [Next.js Documentation](https://nextjs.org/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [NextAuth.js Documentation](https://next-auth.js.org/)
- [TailwindCSS Documentation](https://tailwindcss.com/docs)
- [React Hook Form](https://react-hook-form.com/)
- [Zod Documentation](https://zod.dev/)

---

## Contacto y Soporte

Si tienes dudas o necesitas ayuda:

1. Revisa esta documentación
2. Busca en los issues del repositorio
3. Crea un nuevo issue con descripción detallada

¡Gracias por contribuir! 🎉