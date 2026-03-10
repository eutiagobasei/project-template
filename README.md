# Project Template

Full-stack template with NestJS, Prisma, React, and Vite.

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18 + Vite + TypeScript |
| UI | TailwindCSS + shadcn/ui + Radix UI |
| State | TanStack React Query |
| Forms | React Hook Form + Zod |
| Backend | NestJS 11 + TypeScript |
| ORM | Prisma |
| Database | PostgreSQL 16 |
| Cache/Queue | Redis 7 |
| Storage | MinIO (S3-compatible) |
| Auth | JWT + Passport |

## Quick Start

### Local Development

1. **Clone and install**
   ```bash
   git clone https://github.com/eutiagobasei/project-template.git my-project
   cd my-project
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your database connection
   ```

3. **Setup database**
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

4. **Start development**
   ```bash
   npm run dev
   ```

   - Frontend: http://localhost:5173
   - Backend: http://localhost:3000/api
   - Swagger: http://localhost:3000/api/docs

### Using VPS Dev Environment

If connecting to remote dev services:

```bash
cp .env.dev.example .env
# Update with your VPS credentials
npm run dev
```

## Commands

```bash
# Development
npm run dev              # Start frontend + backend
npm run dev:api          # Backend only
npm run dev:web          # Frontend only

# Database
npm run db:migrate       # Run migrations
npm run db:generate      # Generate Prisma client
npm run db:studio        # Open Prisma Studio
npm run db:seed          # Seed database

# Build & Test
npm run build            # Build all
npm run test             # Run tests
npm run test:cov         # With coverage
npm run lint             # Lint all
npm run lint:fix         # Fix lint issues

# Code Generation
npm run generate:module  # Generate CRUD module
```

## Project Structure

```
├── apps/
│   ├── api/              # NestJS backend
│   │   └── src/
│   │       ├── modules/  # Feature modules
│   │       ├── common/   # Shared utilities
│   │       └── prisma/   # Database service
│   └── web/              # React frontend
│       └── src/
│           ├── components/
│           ├── contexts/
│           ├── hooks/
│           ├── lib/
│           └── pages/
├── prisma/
│   ├── schema.prisma     # Database schema
│   └── seed.ts           # Seed data
├── scripts/
│   └── generators/       # Code generators
└── docker/               # Docker configs
```

## Generating Modules

Create a new CRUD module:

```bash
npm run generate:module -- Product --fields "name:string,price:float,categoryId:uuid"
```

This generates:
- Controller with CRUD endpoints
- Service with business logic
- DTOs (Create, Update, Response)
- Unit tests
- Prisma model snippet

See [CRUD_PATTERNS.md](docs/guides/CRUD_PATTERNS.md) for details.

## Authentication

Default test users (after seeding):

| Email | Password | Role |
|-------|----------|------|
| admin@example.com | admin123 | ADMIN |
| user@example.com | admin123 | USER |

## Deployment

### VPS Setup

1. Run setup script on VPS:
   ```bash
   sudo bash scripts/setup-vps.sh
   ```

2. Configure GitHub secrets:
   - `VPS_HOST_DEV` / `VPS_HOST_PROD`
   - `VPS_USER`
   - `VPS_SSH_KEY`

3. Push to `develop` (dev) or `main` (prod)

### Manual Deploy

```bash
# Dev
docker compose -f docker-compose.dev.yml up -d

# Production
docker compose -f docker-compose.prod.yml up -d
```

## Environment Variables

See [.env.example](.env.example) for all variables.

Key variables:
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret for JWT tokens
- `REDIS_HOST` - Redis server
- `MINIO_*` - MinIO configuration

## Documentation

- [CRUD Patterns](docs/guides/CRUD_PATTERNS.md)
- [Testing Guide](docs/guides/TESTING_GUIDE.md)
- [Auth Guide](docs/guides/AUTH_GUIDE.md)

## Claude Code Commands

- `/module <Name>` - Generate CRUD module
- `/plan <feature>` - Plan feature implementation
- `/review [path]` - Code review

## License

MIT
