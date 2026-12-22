import type { Metadata } from "next";
import { BookCard } from "@/components/books/BookCard";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Feedback";
import {
  getPublicAuthors,
  getPublicCatalogue,
  getPublicGenres,
  getPublicUniverses,
} from "@/services/public/queries";
import styles from "../public.module.css";

export const metadata: Metadata = {
  title: "Book Catalogue",
  description: "Browse digital editions, fantasy chronicles, and multi-author works published by Yuverse.",
};

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    genre?: string;
    author?: string;
    universe?: string;
    featured?: string;
    sort?: "latest" | "title" | "featured";
    page?: string;
  }>;
}) {
  const sp = await searchParams;
  const page = Number(sp.page ?? "1") || 1;

  const [{ books, total, pageSize }, genres, authors, universes] = await Promise.all([
    getPublicCatalogue({
      q: sp.q,
      genre: sp.genre,
      author: sp.author,
      universe: sp.universe,
      featured: sp.featured === "true",
      sort: sp.sort ?? "latest",
      page,
      pageSize: 12,
    }),
    getPublicGenres(),
    getPublicAuthors(),
    getPublicUniverses(),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className={`container ${styles.section}`}>
      <div className={styles.sectionHead}>
        <div>
          <p className={styles.eyebrow}>✦ Digital Bookstore</p>
          <h1 className={styles.sectionTitle}>Catalogue</h1>
          <p className={styles.sectionSubtitle}>
            Discover publications available in LKR and USD with free 5-chapter previews.
          </p>
        </div>
      </div>

      <form method="GET" action="/catalogue" className={styles.filterBar}>
        <input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder="Search titles, synopses, or authors..."
          className={styles.filterInput}
          aria-label="Search catalogue"
        />
        <select name="genre" defaultValue={sp.genre ?? ""} className={styles.filterInput} aria-label="Filter by genre">
          <option value="">All Genres</option>
          {genres.map((g) => (
            <option key={g.id} value={g.slug}>{g.name}</option>
          ))}
        </select>
        <select name="author" defaultValue={sp.author ?? ""} className={styles.filterInput} aria-label="Filter by author">
          <option value="">All Authors</option>
          {authors.map((a) => (
            <option key={a.id} value={a.slug}>{a.pen_name}</option>
          ))}
        </select>
        <select name="sort" defaultValue={sp.sort ?? "latest"} className={styles.filterInput} aria-label="Sort publications">
          <option value="latest">Latest Releases</option>
          <option value="featured">Featured First</option>
          <option value="title">Title (A–Z)</option>
        </select>
        <Button type="submit" variant="primary">
          Apply
        </Button>
      </form>

      {universes.length > 0 && sp.universe && (
        <p style={{ marginBottom: "1.5rem", fontSize: "0.85rem", color: "var(--accent-gold)" }}>
          Filtered by Universe: <strong>{sp.universe}</strong> —{" "}
          <a href="/catalogue" style={{ textDecoration: "underline" }}>Clear filter</a>
        </p>
      )}

      {books.length === 0 ? (
        <EmptyState
          title="No Matching Publications"
          description="Try broadening your search keywords or clearing active genre and author filters."
          action={<Button href="/catalogue" variant="outline">Reset Catalogue</Button>}
        />
      ) : (
        <>
          <div className={styles.bookGrid}>
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", gap: "0.75rem", marginTop: "3rem" }}>
              {page > 1 && (
                <Button href={`/catalogue?page=${page - 1}`} variant="outline" size="sm">
                  Previous
                </Button>
              )}
              <span style={{ alignSelf: "center", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <Button href={`/catalogue?page=${page + 1}`} variant="outline" size="sm">
                  Next
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
