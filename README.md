# Municipality Management System

Sistema de gestión de ciudadanos y desarrollo social para organizar información de la población, comunidades y servicios municipales. Permite centralizar registros y apoyar la planificación y el seguimiento de jornadas, eventos y atenciones sociales.

## Funcionalidades

- Gestión y consulta de ciudadanos, incluyendo datos de contacto, ubicación, promotor y clasificación VIP.
- Administración de sectores, comunidades y ubicaciones, con visualización en mapa.
- Registro de eventos y servicios, y seguimiento de la participación ciudadana.
- Administración de promotores, usuarios, roles y etiquetas.
- Paneles y estadísticas para consultar información demográfica, territorial y de participación.
- Gestión de mascotas asociadas a ciudadanos.

## Tecnologías

- Next.js 16 y React 19
- TypeScript
- PostgreSQL
- Prisma ORM 7
- NextAuth.js para autenticación
- Tailwind CSS

## Requisitos

- Node.js 20.9 o superior
- pnpm 9
- PostgreSQL
- Git

## Inicialización local

1. Clona el repositorio y entra en el directorio:

   ```bash
   git clone <URL_DEL_REPOSITORIO>
   cd municipality-management-system
   ```

2. Instala las dependencias. El proceso también genera el cliente de Prisma:

   ```bash
   pnpm install
   ```

3. Crea el archivo de variables de entorno:

   ```bash
   cp env.example.txt .env
   ```

   Configura en `.env` la conexión a PostgreSQL y los datos de autenticación:

   ```env
   DATABASE_URL="postgresql://usuario:contraseña@localhost:5432/sis_san_diego?schema=public"

   NEXTAUTH_URL="http://localhost:3000"
   NEXTAUTH_SECRET=""

   SEED_ADMIN_FIRST_NAME="Admin"
   SEED_ADMIN_LAST_NAME="Principal"
   SEED_ADMIN_EMAIL="admin@ejemplo.com"
   SEED_ADMIN_PASSWORD=""

   SEED_SENSITIVE_BACKUP_PASSWORD=""
   SEED_SENSITIVE_BULK_UPLOAD_PASSWORD=""
   SEED_SENSITIVE_DELETE_ALL_PASSWORD=""
   ```

   Genera un valor seguro para `NEXTAUTH_SECRET`, por ejemplo:

   ```bash
   openssl rand -base64 32
   ```

   Completa las variables `SEED_ADMIN_*` antes de crear el usuario inicial. Las variables `SEED_SENSITIVE_*` configuran las claves para operaciones protegidas; son opcionales si no necesitas esas operaciones.

4. Prepara la base de datos a partir del esquema de Prisma:

   ```bash
   pnpm exec prisma db push
   ```

5. Si necesitas crear los roles y el usuario administrador inicial, ejecuta el seed:

   ```bash
   pnpm exec prisma db seed
   ```

   Configura las credenciales del administrador en `.env` antes de ejecutar el seed. No uses credenciales de ejemplo en entornos compartidos o de producción.

6. Inicia el servidor de desarrollo:

   ```bash
   pnpm dev
   ```

   Abre [http://localhost:3000](http://localhost:3000). La pantalla de inicio de sesión está en `/login`.

## Comandos disponibles

```bash
pnpm dev      # Servidor de desarrollo
pnpm build    # Compilación de producción
pnpm start    # Servidor para la compilación de producción
pnpm lint     # Análisis estático con ESLint
```

Comandos útiles de Prisma:

```bash
pnpm exec prisma generate   # Regenerar el cliente después de cambios al esquema
pnpm exec prisma db push    # Sincronizar el esquema con la base de datos
pnpm exec prisma db seed    # Crear datos iniciales
```

## Estructura principal

```text
app/
├── api/          # API y autenticación
├── components/   # Formularios, paneles, gráficos y componentes de interfaz
├── dashboard/    # Vistas de gestión y análisis
└── lib/          # Acceso a datos, validaciones y utilidades
prisma/
├── schema.prisma # Modelos y relaciones de la base de datos
└── seed.ts       # Datos iniciales y usuario administrador
```

## Seguridad

- No subas `.env` ni publiques credenciales de base de datos.
- Usa secretos y contraseñas propios, fuertes y distintos por entorno.
- Restringe el acceso a la base de datos y protege especialmente las credenciales para operaciones sensibles.