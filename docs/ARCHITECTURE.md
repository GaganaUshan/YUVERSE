# Technical Architecture — Yuverse

**Version:** 1.0  
**Status:** Draft for Architectural Review  

---

## 1. Workspace & Environment Audit

Inspected `c:\Users\DELL\Desktop\Test portfolio\Yuverse`:
- **Existing Files:** Empty workspace (no existing source files, no `package.json`, no `.git` repository).
- **Installed Runtime & Tools:**
  - Node.js: `v26.5.0`
  - npm: `11.17.0`
  - Git: `2.55.0.windows.3`
- **Not Globally Installed:** `pnpm`, `supabase` CLI, `vercel` CLI.
  - *Decision:* Use `npm` as the standard package manager, and invoke `supabase` / `vercel` via local `devDependencies` (`npx supabase`, `npx vercel`) so the repo is self-contained and reproducible across machines.

---

## 2. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["Browser / Client Devices"]
        PUB["Public Website & Bookstore"]
        RDR["Reader Portal & Online Reader"]
        AUTHUI["Author Workspace"]
        ADMUI["Admin CMS"]
    end

    subgraph NextApp["Next.js App Router (Vercel)"]
        RSC["Server Components (SSR/ISR)"]
        SA["Server Actions (Mutations)"]
        RH["Route Handlers (/api/*)"]
        MW["Proxy / Middleware (Auth, Headers, CSP)"]
        SVC["Modular Service Layer (services/*)"]
        VAL["Zod Validation & RBAC (lib/*)"]
    end

    subgraph Supabase["Supabase Platform"]
        SAuth["Supabase Auth (Email, MFA, JWT)"]
        SPG["PostgreSQL + Row Level Security"]
        SStore["Private Storage Buckets"]
    end

    subgraph External["External Services"]
        CLD["Cloudinary (Public Media + Signed Uploads)"]
        PH["PayHere Payment Gateway (LKR / USD)"]
    end

    Client --> MW
    MW --> RSC
    MW --> SA
    MW --> RH
    RSC --> SVC
    SA --> VAL --> SVC
    RH --> VAL --> SVC

    SVC --> SAuth
    SVC --> SPG
    SVC --> SStore
    SVC --> CLD
    RH <--> PH
    Client -.->|"Signed Upload / CDN Delivery"| CLD
    Client -.->|"Checkout Redirect"| PH
    Client -.->|"Short-Lived Signed Download"| SStore
```

---

## 3. Technology Stack & Architectural Decisions

| Layer | Technology | Rationale |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) + React + TypeScript | Hybrid Server Components for SEO/editorial speed and Client Components for interactive reader, wizard, and CMS views. |
| **Styling** | CSS Modules + Global CSS Design Tokens | Matches project requirement; zero Tailwind bloat, clean scoped styles, full control over literary typography and midnight-gold palette. |
| **Validation** | Zod | End-to-end runtime schema validation for Server Actions, Route Handlers, and forms, deriving TypeScript types cleanly. |
| **Database & Auth** | Supabase PostgreSQL + Supabase Auth + RLS | Strong relational integrity, native Row Level Security, built-in TOTP MFA for admins, and versioned SQL migrations. |
| **Private Files** | Supabase Storage (Private Buckets) | Keeps full PDFs, EPUBs, and author drafts off the public internet; enforces entitlement/ownership checks before issuing 60–120s signed URLs. |
| **Public Media** | Cloudinary | Fast global image CDN for covers, portraits, and banners with automatic format/quality optimization and signed CMS uploads. |
| **Payments** | PayHere (Sandbox → Production) | Native Sri Lanka LKR + international USD support with server-side MD5 IPN verification. |
| **Hosting** | Vercel + GitHub | Separate Development, Staging (Preview), and Production environments with environment-scoped secrets. |

---

## 4. Application Directory Structure

```text
Yuverse/
├── docs/                           # Architecture, SRS, ERD, Security, API, Roadmap, Progress
├── public/
│   └── brand/                      # Yuverse logo variants, favicon, OG defaults
├── src/
│   ├── app/
│   │   ├── (public)/               # Editorial public website (Homepage, Catalogue, Books, Authors, Universes, Series, Characters, About, Contact, Legal, Submissions)
│   │   ├── (auth)/                 # Login, Register, Verify Email, Forgot/Reset Password, MFA Verify
│   │   ├── (reader)/               # Reader Portal (/reader/*) and Online Reader (/read/[slug])
│   │   ├── author/                 # Author Workspace (/author/*)
│   │   ├── admin/                  # Protected Administrative CMS (/admin/*)
│   │   ├── api/                    # Route Handlers (PayHere IPN, Checkout, Signed Downloads, Cloudinary Sign, Health)
│   │   ├── layout.tsx              # Root layout with fonts & global CSS
│   │   └── not-found.tsx
│   ├── components/
│   │   ├── ui/                     # Button, Input, Select, Modal, ConfirmDialog, Toast, Skeleton, Badge, Card, EmptyState
│   │   ├── layout/                 # PublicHeader, PublicFooter, DashboardShell, SidebarNav, MobileNav
│   │   ├── books/                  # BookCard, BookGrid, BookHero, CatalogueFilters, PriceTag
│   │   ├── authors/                # AuthorCard, AuthorSpotlight
│   │   ├── characters/             # CharacterCard, CharacterProfile, RelationshipGraph, SpoilerGuard
│   │   ├── reader/                 # OnlineReader, ChapterNav, ReaderSettings, BookmarkDrawer, DownloadButton
│   │   └── dashboards/             # StatCard, DataTable, BookWizard (10 steps), ApprovalQueue, RoyaltyTable
│   ├── lib/
│   │   ├── supabase/               # server.ts (cookie SSR), client.ts (browser), admin.ts (service_role, server-only), middleware.ts
│   │   ├── cloudinary/             # sign.ts (server-only), url.ts
│   │   ├── payments/               # payhere.ts (hash generation, IPN verification, sandbox/live adapter)
│   │   ├── permissions/            # rbac.ts (role/permission checks, guards for Server Components/Actions/Routes)
│   │   ├── validation/             # Zod schemas per domain
│   │   └── utils/                  # currency formatting, slugify, rate-limit, audit logger
│   ├── services/
│   │   ├── books/                  # Book CRUD, catalogue search, preview enforcement
│   │   ├── authors/                # Author profiles, multi-author assignments, analytics
│   │   ├── characters/             # Character encyclopedia & relationships
│   │   ├── publications/           # Submission & approval state machine
│   │   ├── reader/                 # Library, reading progress, bookmarks, secure downloads
│   │   ├── orders/                 # Checkout, PayHere IPN settlement, entitlements, refunds
│   │   ├── royalties/              # Agreement validation (100% check), ledger calculation, statements
│   │   └── cms/                    # Homepage sections, site settings, audit logs, notifications
│   ├── styles/
│   │   ├── tokens.css              # Color, typography, spacing, radius, elevation, motion tokens
│   │   ├── globals.css             # Reset, editorial typography defaults, focus rings, scrollbar
│   │   └── reader-themes.css       # Light, Dark, and Midnight reading themes
│   ├── types/                      # Domain TypeScript types & generated Supabase DB types
│   └── hooks/                      # Client hooks (useAutosave, useToast, useReaderSettings)
└── supabase/
    ├── config.toml
    ├── migrations/                 # Version-controlled SQL migrations
    ├── seed.sql                    # Development seed (roles, permissions, The College of Zodiac – Book I)
    └── tests/                      # pgTAP / SQL RLS security verification tests
```

---

## 5. Key Subsystem Designs

### 5.1 Online Reading & Free Preview Isolation
- **Two-Layer Storage:**
  1. **Online Reading (`book_chapters`):** Chapters are stored cleanly as structured text/HTML-sanitized content in PostgreSQL with `chapter_number`, `title`, `content`, and `is_preview`. A database `CHECK` constraint guarantees `is_preview = true` is only allowed when `chapter_number BETWEEN 1 AND 5`.
  2. **Downloadable & Uploaded Files (`book_files` + Supabase Storage):**
     - `book-previews`: Independent preview PDF/EPUB (<= 5 chapters), approved by Admin.
     - `book-full`: Complete PDF and EPUB files. **Never** served via public URLs or preview routes.
     - `manuscript-drafts`: Author work-in-progress uploads.
     - `author-private`: Contracts and private author documents.
- **Enforcement:** Guest/unentitled queries can *only* select rows from `book_chapters` where `is_preview = true AND chapter_number <= 5` for `published` books. Entitled readers can select all chapters and request 60-second signed download URLs for `book-full` files.

### 5.2 Commerce, PayHere & Entitlement State Machine

```mermaid
stateDiagram-v2
    [*] --> Pending: Reader initiates checkout
    Pending --> Paid: Verified PayHere IPN (status_code = 2)
    Pending --> Failed: PayHere IPN (status_code = -1 or -2)
    Pending --> Cancelled: PayHere IPN (status_code = 0) or Timeout
    Paid --> Refunded: Admin processes refund
    Paid --> Chargeback: PayHere IPN (status_code = -3)

    note right of Paid
      Atomic DB Transaction:
      1. Record payment (idempotent on gateway_payment_id)
      2. Update order status -> paid
      3. Grant active entitlement
      4. Compute & insert royalty_ledger entries
      5. Notify reader & authors
    end note

    note right of Refunded
      1. Record refund transaction
      2. Apply configured entitlement policy (revoke by default)
      3. Insert negative adjustment in royalty_ledger
      4. Log in audit_logs
    end note
```

### 5.3 Royalty Calculation Pipeline
For each verified paid `order_item`:
1. `gross_amount` = `order_item.unit_price` (in `order.currency`: `LKR` or `USD`).
2. `gateway_fee` = configured PayHere fee (percentage + fixed fee if applicable, stored per transaction).
3. `other_deductions` = configured platform/tax deductions (default `0.00`).
4. `net_distributable` = `gross_amount - gateway_fee - other_deductions`.
5. Look up active `royalty_agreements` for the `book_id`:
   - `platform_share_pct` (Yuverse %) vs `author_pool_pct` (`100 - platform_share_pct`).
   - Within `book_authors` / `royalty_agreements`, each author's `author_share_pct` of the author pool sums to **100.00%** (enforced before activation).
6. Insert immutable `royalty_ledger` credit rows (one per author) with `settlement_status = 'pending'`.
7. On refund/chargeback, insert immutable negative adjustment rows referencing the original order.

### 5.4 Visual Design System
Inspired directly by the Explora publishing reference:
- **Canvas & Depth:** Deep midnight purple `#100D1B` primary canvas, `#191426` secondary sections, `#211A30` elevated cards with subtle `1px solid rgba(215, 189, 121, 0.14)` hairline borders.
- **Typography:**
  - Display & Editorial Headings: `Cormorant Garamond` (uppercase letter-spaced titles in `#D7BD79` or `#F4F0E8`, weight 400–600).
  - Body & Interface: `Manrope` (clean, legible sans-serif for synopses, forms, tables, and dashboards).
- **Signature Motifs:**
  - Subtle antique gold 4-point star/sparkle accents (`✦`) in hero and genre marquee (`FANTASY ✦ ZODIAC ✦ SCI-FI ✦ MYTHOLOGY ✦ EPIC`).
  - Circular thin-border arrow buttons (`Discover →`, `Read Preview →`) alongside solid antique gold primary CTAs.
  - Translucent plum review cards with subtle pagination dots.
  - Circular author portraits with soft golden rim glow.
- **Yuverse Brand Mark:** Stored under `public/brand/` with a clean transparent dark-mode version ensuring both the upper `YU` and boxed `VERSE` elements have high contrast against `#100D1B`.
