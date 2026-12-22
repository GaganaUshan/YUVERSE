# Software Requirements Specification (SRS) — Yuverse

**Version:** 1.0  
**Status:** Draft for Architectural Review  
**Platform:** Yuverse — *A Universe of Stories.*  
**Initial Publisher:** Yuverse  
**Flagship Publication:** *The College of Zodiac – Book I* by Gagana Yushan  

---

## 1. Purpose & Product Vision

**Yuverse** is an independent, multi-author digital publishing and literary platform serving readers in Sri Lanka and internationally. It combines:

1. A cinematic, editorial **public publishing house website** and **digital bookstore**.
2. A **free preview system** (strictly capped at 5 independently prepared chapters).
3. A **reader portal** with an online reading experience, progress tracking, bookmarks, and secure PDF/EPUB downloads.
4. A **character encyclopedia**, **book series**, and **fictional universe** explorer.
5. A **multi-author workspace** with guided book creation, draft autosave, manuscript uploads, submission tracking, and transparent royalty/earnings statements.
6. A **protected administrative CMS** governing content, approvals, commerce, royalties, refunds, dynamic homepage composition, and audit trails.

The platform launches with Yuverse as publisher and *The College of Zodiac – Book I* (Gagana Yushan) as the flagship title, while being architected from day one to scale to multiple authors, co-authored works, series, and fictional universes.

---

## 2. User Roles & Capabilities

| Role | Category | Core Capabilities |
| :--- | :--- | :--- |
| **Guest** | Public | Browse catalogue, view books/authors/characters/series/universes, read up to 5 free preview chapters, subscribe to newsletter, submit contact/publishing inquiries. Cannot purchase or access full manuscripts. |
| **Reader** | Authenticated | All Guest capabilities plus: purchase books (LKR/USD), access personal Library, read purchased books online, save bookmarks & reading progress, download purchased PDF/EPUB via short-lived signed URLs, view order history, submit reviews, manage profile/settings. |
| **Author** | Authenticated (can also be Reader) | Manage author profile, create/edit own draft publications via 10-step wizard, upload covers & manuscripts, manage characters/series/universes linked to own books, submit for review, track approval status, view own book sales, royalties, earnings statements, and notifications. Isolated from other authors' unpublished works and financials. Cannot approve own books or edit royalty agreements. |
| **Publishing Admin** | Admin | Manage authors, review/approve/reject/request revisions on publications and preview files, manage books, characters, series, universes, genres, public media, homepage sections, and moderate reviews. |
| **Finance Admin** | Admin | View financial records, transactions, and orders; manage refunds; manage royalty agreements and statements; approve manual author settlements. |
| **Super Admin** | Admin | Full platform access across all Publishing and Finance capabilities plus user/role management, royalty configuration, website settings, and audit log oversight. |

*Rule:* Administrative accounts must never be hardcoded in application source code. Roles are assigned via database records and protected by RBAC + MFA.

---

## 3. Functional Requirements

### 3.1 Public Website
- **Pages:** Homepage (`/`), Catalogue (`/catalogue`), Book Details (`/books/[slug]`), Author Directory (`/authors`), Author Profiles (`/authors/[slug]`), Fictional Universes (`/universes`, `/universes/[slug]`), Book Series (`/series`, `/series/[slug]`), Character Encyclopedia (`/books/[slug]/characters`, `/characters/[slug]`), About Yuverse (`/about`), Contact (`/contact`), Privacy Policy (`/privacy`), Terms & Conditions (`/terms`), Publishing Submissions (`/submissions`), Login (`/login`), Registration (`/register`), Password Recovery (`/forgot-password`, `/reset-password`).
- **Dynamic Homepage Sections (CMS-controlled):**
  1. Premium Hero Section
  2. Featured Publications
  3. Latest Releases
  4. Featured Authors
  5. Explore Literary Genres (editorial strip / cards)
  6. Featured Fictional Universes
  7. Publishing House Introduction ("Who We Are")
  8. Author Submission Invitation
  9. Newsletter Subscription
  10. Footer with legal & social links
- **Catalogue:** Full-text search, genre filter, author filter, series/universe filter, sorting (newest, title, price, featured), pagination, featured & latest highlights.

### 3.2 Book Management & Publication Lifecycle
- **Attributes:** Title, subtitle, unique slug, short description, full synopsis, cover image (Cloudinary), multiple authors (with role & display order), genres, language, ISBN, edition, publication date, page count, series, universe, book sequence number, LKR price, USD price, publication status, preview files/chapters, full PDF file, full EPUB file, SEO metadata (meta title, meta description, OG image).
- **Statuses:** `draft` → `under_review` → `approved` → `scheduled` → `published` → `unpublished` / `archived`.
- Revision loop: `under_review` → `draft` (with reviewer feedback notification).

### 3.3 Free Preview System
- Accessible to Guests and authenticated Readers.
- Maximum **5 chapters** enforced at database, service, and UI levels.
- Preview content/files are **independently prepared** and stored separately from full manuscripts (`book-previews` bucket and `book_chapters` with `is_preview = true` & `chapter_number <= 5`).
- Full manuscript files (`book-full`, `manuscript-drafts`) are **never** exposed through preview endpoints.
- Authors submit previews; Publishing/Super Admins approve them before publication.
- After chapter 5 (or final preview chapter), the reader displays a purchase invitation CTA.

### 3.4 Digital Bookstore & PayHere Commerce
- **Dual Currency:** Explicit `LKR` and `USD` pricing per book (`book_prices`). Explicit currency selection at checkout.
- **Immutable Order Snapshots:** Order items store exact `unit_price`, `currency`, and book title snapshot at purchase time; later price edits never alter historical orders.
- **PayHere Flow:**
  1. Authenticated reader initiates checkout → server creates `pending` order + `order_items`.
  2. Server computes PayHere checkout payload & MD5 hash using server-side merchant secret.
  3. Reader completes payment on PayHere (sandbox in dev/staging, live in prod).
  4. PayHere sends server-to-server IPN webhook (`POST /api/payments/payhere/notify`).
  5. Server verifies `merchant_id`, `md5sig`, `order_id`, `payhere_amount`, `payhere_currency`, and idempotency (`payment_id`).
  6. Only upon verified `status_code = 2` (Success) does the server mark order `paid`, grant `entitlements`, and post `royalty_ledger` entries.
  7. Browser redirect to `/checkout/success` **never** grants entitlements; it polls/reads server order state.
  8. Failed/canceled/chargedback payments create no entitlement; refunds follow configurable access revocation policy and create negative royalty ledger adjustments.

### 3.5 Reader Portal
- **Routes:** `/reader/dashboard`, `/reader/library`, `/reader/purchased`, `/reader/history`, `/reader/bookmarks`, `/reader/orders`, `/reader/profile`, `/reader/settings`, `/read/[slug]` (full & preview online reader).
- **Online Reading Interface:** Chapter navigation, previous/next chapter, reading progress bar & percentage, resume reading from last position, font size adjustment, light/dark reading themes (plus Yuverse midnight theme), bookmarks with optional notes, responsive mobile-first layout, server-persisted reading position.
- **Downloads:** PDF and EPUB downloads require an active `entitlement`, generate short-lived signed URLs from private Supabase Storage (`book-full`), and log every download in `downloads`.

### 3.6 Character Encyclopedia
- Dedicated per-book and cross-book character pages.
- **Fields:** Name, portrait (Cloudinary), short description, biography, role (`main`, `supporting`, `antagonist`, `historical`, `mystery`), zodiac sign, element, powers, personality, relationships (typed links to other characters), additional artwork, spoiler visibility toggle (`spoiler_level` / `is_spoiler`), display order.
- Characters can be linked to multiple books (`character_books`).
- Authors manage characters for their own books; Admins manage all characters.

### 3.7 Author Dashboard & Multi-Author Support
- **Routes:** `/author/dashboard`, `/author/books`, `/author/books/new`, `/author/books/[id]/edit`, `/author/manuscripts`, `/author/characters`, `/author/media`, `/author/submissions`, `/author/analytics`, `/author/earnings`, `/author/statements`, `/author/profile`, `/author/notifications`.
- **Dashboard Metrics:** Total publications, published books, draft books, pending approvals, total copies sold, gross sales, net earnings, pending earnings, paid earnings.
- **10-Step Guided Book Creation Wizard (with draft autosave):**
  1. Basic Information
  2. Author Assignments
  3. Genre & Categories
  4. Cover Artwork
  5. Character Information
  6. Preview Manuscript
  7. Full Manuscript
  8. Pricing (LKR & USD)
  9. Royalty Agreements (read-only/proposed view; activated by Admin)
  10. Final Review & Submission
- **Multi-Author Rules:** Many-to-many (`book_authors`) supporting `primary_author`, `co_author`, `contributor`, display order, individual royalty percentage, contract reference, agreement status. Total author royalty percentages for an active agreement must equal **100%** of the author royalty pool (validated in DB and service layer). Authors cannot modify active royalty agreements.

### 3.8 Administrative CMS
- **Routes:** `/admin/dashboard`, `/admin/books`, `/admin/authors`, `/admin/characters`, `/admin/series`, `/admin/universes`, `/admin/readers`, `/admin/orders`, `/admin/payments`, `/admin/royalties`, `/admin/reviews`, `/admin/media`, `/admin/reports`, `/admin/settings`, `/admin/roles`, `/admin/audit-logs`.
- **Statistics:** Total books, published books, draft publications, pending approvals, total authors, registered readers, total orders, gross revenue (by currency), refunds, outstanding author earnings.
- **Dynamic Control:** Adding/editing books, authors, characters, series, universes, genres, announcements, and homepage sections updates the public website without code changes.
- **Audit Logging:** Every administrative write/approval/refund/role change is recorded in `audit_logs`.

---

## 4. Visual Design System & UX Requirements

- **Primary Visual Inspiration:** Explora literary publishing house aesthetic (deep midnight purple/navy canvas, antique gold serif display typography, generous negative space, subtle star/sparkle accents, circular ghost-border arrow CTAs, editorial genre marquee, translucent plum review cards, circular author portraits).
- **Logo Integration:** The provided **YUVERSE** mark uses white/light upper lettering above a boxed `VERSE` block. On `#100D1B` / `#191426` dark surfaces, we will render a transparent-background dark-mode SVG/PNG variant with crisp contrast and antique gold hover accents.
- **Design Tokens:**
  - Backgrounds: `--bg-primary: #100D1B`, `--bg-secondary: #191426`, `--bg-surface: #211A30`
  - Accents: `--accent-gold: #D7BD79`, `--accent-gold-light: #E9D9A9`
  - Text: `--text-primary: #F4F0E8`, `--text-secondary: #B8B0C4`
  - Fonts: `Cormorant Garamond` (serif headings & literary titles), `Manrope` (clean sans-serif UI & dashboard controls).
- **Styling Architecture:** CSS Modules + organized global CSS design tokens (`styles/tokens.css`, `styles/globals.css`). No Tailwind or bloated UI frameworks.
- **UX Standards:** Fully responsive, mobile-first reading experience, WCAG AA contrast, loading skeletons, empty states, error boundaries, confirmation dialogs for destructive actions, toast notifications, and zero dead/placeholder buttons in completed modules.

---

## 5. Non-Functional Requirements

- **Security:** Supabase RLS on all exposed tables, server-side RBAC, Zod input validation, CSP & strict HTTP headers, rate limiting on auth/webhooks/downloads, Admin MFA, private storage with short-lived signed URLs, zero client-side secrets.
- **Maintainability:** Strict TypeScript (no unnecessary `any`), modular service layer separated from UI, version-controlled SQL migrations.
- **Performance:** Next.js App Router Server Components for public pages, optimized Cloudinary image delivery (`f_auto,q_auto`), indexed PostgreSQL queries, pagination on all list views.

---

## 6. Mandatory Acceptance & Verification Scenarios

1. Guest can browse books.
2. Guest can read up to five preview chapters.
3. Guest cannot access complete publications.
4. Reader can purchase a publication.
5. Successful verified payment creates an entitlement.
6. Failed payment creates no entitlement.
7. Duplicate payment notifications create no duplicate records.
8. Reader can download purchased books.
9. Author A cannot access Author B's unpublished manuscripts.
10. Author cannot approve their own publication.
11. Administrator can approve publications.
12. Multiple authors can be associated with a book.
13. Reader cannot access another reader's orders.
14. Refunded purchases follow the configured access policy.
15. All administrative operations are logged.
