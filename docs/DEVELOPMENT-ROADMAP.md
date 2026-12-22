# Development Roadmap — Yuverse

**Version:** 1.0  
**Status:** Draft for Architectural Review  

---

## Phase 0 — Architecture, Database & Security Blueprint (Current)
- [x] Inspect workspace and development environment.
- [x] Produce SRS, Technical Architecture, Database ERD, Security/RBAC/RLS Spec, API Spec, Roadmap, and Progress Tracker.
- [ ] **Gate:** User review & approval of architecture and database design.

---

## Phase 1 — Project Foundation
**Goal:** Bootstrapped Next.js + TypeScript + CSS Modules app, Supabase migrations, Auth + RBAC + RLS, and Yuverse Design System.
- Initialize Next.js (App Router, TypeScript, ESLint) without Tailwind bloat.
- Configure `styles/tokens.css`, `styles/globals.css`, `Cormorant Garamond` & `Manrope` fonts, and core UI primitives (`Button`, `Input`, `Card`, `Modal`, `ConfirmDialog`, `Toast`, `Skeleton`, `Badge`, `EmptyState`).
- Add Yuverse brand assets (`public/brand/`).
- Create all 9 versioned SQL migrations (`supabase/migrations/0001`–`0009`) and `supabase/seed.sql` (*The College of Zodiac – Book I* by Gagana Yushan).
- Implement `lib/supabase/` (`client.ts`, `server.ts`, `admin.ts`, `middleware.ts`), `lib/permissions/rbac.ts`, and `lib/validation/`.
- Implement Auth flows (`/login`, `/register`, `/forgot-password`, `/reset-password`, email verification, session handling, Admin MFA enrollment/check).
- Configure security headers & CSP in `next.config.ts`.
- **Verification Gate:** `npx tsc --noEmit`, `npm run lint`, `npm run build`, and auth/RBAC smoke tests.

---

## Phase 2 — Administrative CMS
**Goal:** Protected `/admin/*` workspace controlling all platform data dynamically.
- Build Admin layout shell with role-aware navigation & MFA guard.
- Implement `/admin/dashboard` (KPIs), `/admin/books` (CRUD + approval queue + preview approval), `/admin/authors`, `/admin/characters`, `/admin/series`, `/admin/universes`, `/admin/readers`, `/admin/reviews`, `/admin/media` (Cloudinary signed uploads), `/admin/settings` (including dynamic homepage sections), `/admin/roles`, and `/admin/audit-logs`.
- Ensure all administrative mutations record immutable `audit_logs`.
- **Verification Gate:** Create/approve *The College of Zodiac – Book I*, verify audit logs, verify non-admins are blocked.

---

## Phase 3 — Public Website
**Goal:** Cinematic, Explora-inspired literary publishing house website driven dynamically by the CMS.
- Build public header, footer, and CMS-driven Homepage (all 10 sections).
- Build `/catalogue` (search, genre/author/universe/series filters, sort, pagination).
- Build `/books/[slug]` (cover, metadata, LKR/USD pricing, synopsis, preview CTA, purchase CTA, reviews, author spotlight, more by author, character link).
- Build `/authors`, `/authors/[slug]`, `/universes`, `/universes/[slug]`, `/series`, `/series/[slug]`, `/books/[slug]/characters`, `/characters/[slug]` (with spoiler guards & relationships).
- Build `/about`, `/contact`, `/submissions`, `/privacy`, `/terms`, dynamic SEO metadata, `sitemap.ts`, and `robots.ts`.
- **Verification Gate:** Responsive desktop/mobile check, guest browsing, zero dead links, clean TypeScript/lint/build.

---

## Phase 4 — Reader Portal & Online Reading System
**Goal:** Authenticated reader library, secure 5-chapter preview reader, full online reader, and signed PDF/EPUB downloads.
- Build `/reader/dashboard`, `/reader/library`, `/reader/purchased`, `/reader/history`, `/reader/bookmarks`, `/reader/orders`, `/reader/profile`, `/reader/settings`.
- Build `/read/[slug]` online reader: chapter navigation, prev/next, progress bar, resume reading, font size controls, Light/Dark/Midnight reading themes, bookmarks, and post-chapter-5 purchase CTA for previews.
- Implement `/api/reader/downloads/[bookFileId]` with active entitlement verification, 60s signed URLs from `book-full`, and `downloads` logging.
- **Verification Gate:** Verify guests read max 5 preview chapters and cannot access full chapters/files; entitled readers read all chapters and download PDF/EPUB.

---

## Phase 5 — Author Portal & Multi-Author Workflow
**Goal:** Complete isolated author workspace with 10-step autosaving book wizard and earnings visibility.
- Build `/author/dashboard` (metrics), `/author/books`, `/author/books/new` & `/author/books/[id]/edit` (10-step wizard with draft autosave), `/author/manuscripts`, `/author/characters`, `/author/media`, `/author/submissions`, `/author/analytics`, `/author/earnings`, `/author/statements`, `/author/profile`, `/author/notifications`.
- Enforce strict author isolation (Author A cannot see Author B's drafts/manuscripts/earnings) and prevent authors from self-approving or editing royalty agreements.
- **Verification Gate:** End-to-end draft creation, autosave, manuscript upload, submission, and cross-author isolation tests.

---

## Phase 6 — Commerce, PayHere & Royalty System
**Goal:** Full LKR/USD checkout, PayHere sandbox integration, verified IPN entitlements, refunds, and royalty ledger/settlements.
- Implement `/api/checkout/create`, PayHere checkout redirect/modal, `/checkout/success`, `/checkout/cancel`, and `/api/payments/payhere/notify` (with MD5 signature verification, merchant/amount/currency checks, and idempotency).
- Implement `/admin/orders`, `/admin/payments`, `/admin/royalties`, and `/admin/reports`.
- Implement royalty agreement 100% pool validation, automatic `royalty_ledger` posting on verified payment, refund handling with configurable access policy + negative ledger adjustment, and manual settlement approval.
- **Verification Gate:** Sandbox payment flow, failed payment = no entitlement, duplicate IPN = no duplicate rows, refund policy test, multi-author royalty split math verification.

---

## Phase 7 — Security Testing, Performance & Production Readiness
**Goal:** Full verification of all 15 mandatory test scenarios and Vercel deployment preparation.
- Write and run database RLS security tests (`supabase/tests/`), unit/integration tests for services, PayHere webhook tests, and E2E workflow checks across all 15 mandatory scenarios.
- Mobile & accessibility audit, performance/bundle check, environment variable template (`.env.example`), and Vercel Dev/Staging/Production deployment checklist.

---

## External Credentials Checklist (Needed Before Live Integrations)

No production secrets should ever be pasted into source files. Place them in `.env.local` (gitignored) and Vercel Environment Variables:
1. **Supabase:** `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
2. **Cloudinary:** `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
3. **PayHere (Sandbox first):** `PAYHERE_MERCHANT_ID`, `PAYHERE_MERCHANT_SECRET`, `PAYHERE_ENV=sandbox`
4. **App URL:** `NEXT_PUBLIC_APP_URL`

*Note:* If any external credentials are not yet configured during development, Yuverse will include clean sandbox/mock adapters clearly flagged for development only, and never fake payment confirmations in production.
