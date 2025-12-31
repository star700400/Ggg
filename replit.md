# EduFlow - Student Management System

## Overview

EduFlow is a comprehensive student management system built for educational institutions. The application provides a modern Arabic-language interface (RTL) for managing students, classes, attendance tracking, and fee collection. It features a React frontend with a clean dashboard UI and an Express backend connected to PostgreSQL for data persistence.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with CSS variables for theming
- **Charts**: Recharts for data visualization
- **Internationalization**: Custom i18n context supporting Arabic (RTL) as primary language

The frontend follows a page-based structure with reusable components:
- Pages: Dashboard, Students, Student Profile, Classes, Class Detail, Fees, Attendance
- Layout components wrap pages with sidebar navigation and header
- All text uses Arabic translations with RTL support

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Style**: RESTful JSON API under `/api` prefix
- **Build Tool**: esbuild for production bundling, Vite for development

The server handles:
- Static file serving in production
- Vite dev server integration in development
- API routes for CRUD operations on students and users

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-kit for migrations
- **Schema Location**: `shared/schema.ts` (shared between frontend and backend)
- **Validation**: Zod schemas generated from Drizzle schemas via drizzle-zod

Current database tables:
- `users`: Basic authentication (id, username, password)
- `students`: Student records with personal info, grade, section, guardian details, fees status

### Key Design Patterns
- **Shared Types**: Schema definitions in `/shared` are imported by both client and server
- **Storage Interface**: Abstract `IStorage` interface allows swapping implementations
- **Path Aliases**: `@/` for client source, `@shared/` for shared code, `@assets/` for attached assets

## External Dependencies

### Database
- PostgreSQL via `DATABASE_URL` environment variable
- Connection pooling with `pg` driver

### Third-Party Services
- No external API integrations currently configured
- Session storage uses `connect-pg-simple` for PostgreSQL-backed sessions

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit`: Database ORM and migrations
- `@tanstack/react-query`: Async state management
- `@radix-ui/*`: Accessible UI primitives
- `recharts`: Chart components
- `date-fns`: Date manipulation
- `zod`: Schema validation

### Development Tools
- Vite with HMR for frontend development
- Replit-specific plugins for development banners and error overlays
- Custom meta images plugin for OpenGraph tags