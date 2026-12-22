# YUVERSE

**A Universe of Stories.** — Independent Multi-Author Digital Publishing & Literary Platform.

- **Initial Publisher:** Yuverse
- **Flagship Publication:** *The College of Zodiac – Book I* by Gagana Yushan
- **Stack:** Next.js (App Router), TypeScript, CSS Modules, Supabase (PostgreSQL, Auth, RLS, Private Storage), Cloudinary, PayHere (LKR & USD), Vercel.

## Documentation

- [Software Requirements Specification](docs/SRS.md)
- [Technical Architecture](docs/ARCHITECTURE.md)
- [Database ERD & Migrations](docs/DATABASE-ERD.md)
- [Security, RBAC & RLS](docs/SECURITY.md)
- [API Specification](docs/API-SPECIFICATION.md)
- [Development Roadmap](docs/DEVELOPMENT-ROADMAP.md)
- [Project Progress](docs/PROGRESS.md)

## Getting Started

1. Copy `.env.example` to `.env.local` and configure your Supabase, Cloudinary, and PayHere Sandbox credentials.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Apply the versioned SQL migrations in `supabase/migrations/` and (for development) `supabase/seed.sql` to your Supabase project.
