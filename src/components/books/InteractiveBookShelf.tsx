"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Heart, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";
import { formatCurrency } from "@/lib/utils/format";
import type { PublicBook } from "@/services/public/queries";
import styles from "./InteractiveBookShelf.module.css";

interface ShelfCardData {
  id: string;
  title: string;
  subtitle: string | null;
  slug: string;
  author: string;
  edition: string;
  shortDescription: string;
  coverUrl: string | null;
  priceLkr: number | null;
  priceUsd: number | null;
  accentGradient: string;
  isPlaceholder?: boolean;
}

const PLACEHOLDER_SLOTS: ShelfCardData[] = [
  {
    id: "slot-1",
    title: "Your First Publication",
    subtitle: null,
    slug: "",
    author: "Yuverse Publishing",
    edition: "Coming Soon • Slot I",
    shortDescription:
      "Add your first book in Admin CMS (/admin/books) or Author Studio (/author/books/new). Once published, its cover, synopsis, and live preview link appear automatically here.",
    coverUrl: null,
    priceLkr: null,
    priceUsd: null,
    accentGradient: "linear-gradient(155deg, #253348 0%, #151b28 100%)",
    isPlaceholder: true,
  },
  {
    id: "slot-2",
    title: "Upcoming Chronicle",
    subtitle: null,
    slug: "",
    author: "Yuverse Publishing",
    edition: "Coming Soon • Slot II",
    shortDescription:
      "Every published edition appears on this interactive gallery shelf with hover elevation, expandable synopsis drawer, and instant 5-chapter preview access.",
    coverUrl: null,
    priceLkr: null,
    priceUsd: null,
    accentGradient: "linear-gradient(155deg, #5a384c 0%, #241724 100%)",
    isPlaceholder: true,
  },
  {
    id: "slot-3",
    title: "Featured Anthology",
    subtitle: null,
    slug: "",
    author: "Yuverse Publishing",
    edition: "Coming Soon • Slot III",
    shortDescription:
      "Support multiple authors, LKR & USD pricing, spoiler-safe character dossiers, and secure PDF/EPUB downloads directly from your CMS.",
    coverUrl: null,
    priceLkr: null,
    priceUsd: null,
    accentGradient: "linear-gradient(155deg, #2f433d 0%, #16211e 100%)",
    isPlaceholder: true,
  },
];

const CARD_GRADIENTS = [
  "linear-gradient(155deg, #253348 0%, #151b28 100%)",
  "linear-gradient(155deg, #5a384c 0%, #241724 100%)",
  "linear-gradient(155deg, #2f433d 0%, #16211e 100%)",
  "linear-gradient(155deg, #3e3054 0%, #1a1426 100%)",
];

export function InteractiveBookShelf({ books }: { books: PublicBook[] }) {
  const { pushToast } = useToast();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [favourites, setFavourites] = useState<string[]>([]);

  const items: ShelfCardData[] =
    books.length > 0
      ? books.slice(0, 6).map((b, idx) => ({
          id: b.id,
          title: b.title,
          subtitle: b.subtitle,
          slug: b.slug,
          author: b.authors.map((a) => a.pen_name).join(", ") || "Yuverse Author",
          edition: b.edition,
          shortDescription:
            b.short_description ||
            b.full_synopsis?.slice(0, 200) ||
            "Explore this digital edition on Yuverse.",
          coverUrl: b.cover_image_url,
          priceLkr: b.priceLkr,
          priceUsd: b.priceUsd,
          accentGradient: CARD_GRADIENTS[idx % CARD_GRADIENTS.length]!,
        }))
      : PLACEHOLDER_SLOTS;

  function toggleFavourite(item: ShelfCardData) {
    const exists = favourites.includes(item.id);
    setFavourites((prev) =>
      exists ? prev.filter((id) => id !== item.id) : [...prev, item.id],
    );
    pushToast({
      tone: "success",
      title: exists ? "Removed from Favourites" : "Added to Favourites",
      description: exists
        ? `"${item.title}" removed from your saved list.`
        : `"${item.title}" saved to your favourites.`,
    });
  }

  return (
    <section className={styles.shelfSection} aria-label="Curated Book Gallery">
      <div className="container">
        <div className={styles.headerRow}>
          <div>
            <p className={styles.eyebrow}>✦ Curated Shelf</p>
            <h2 className={styles.heading}>
              {books.length > 0 ? "Tap a Volume to Preview" : "Your Showcase Bookshelf"}
            </h2>
          </div>
          <div className={styles.headerActions}>
            {books.length === 0 ? (
              <Button href="/admin/books" variant="outline" size="sm">
                <Plus size={14} /> Add Books in CMS
              </Button>
            ) : (
              <Button href="/catalogue" variant="orbital" size="sm">
                Full Catalogue <ArrowRight size={14} />
              </Button>
            )}
          </div>
        </div>

        <div className={styles.track}>
          {items.map((item) => {
            const isExpanded = expandedId === item.id;
            const isFav = favourites.includes(item.id);

            return (
              <div
                key={item.id}
                className={`${styles.cardShell} ${isExpanded ? styles.cardExpanded : ""}`}
              >
                {/* Book Cover Trigger */}
                <button
                  type="button"
                  className={styles.coverTrigger}
                  onClick={() => setExpandedId(isExpanded ? null : item.id)}
                  aria-expanded={isExpanded}
                  aria-label={`Inspect ${item.title}`}
                >
                  <div className={styles.coverFrame} style={{ background: item.accentGradient }}>
                    <div className={styles.spineLine} aria-hidden="true" />
                    {item.coverUrl ? (
                      <Image
                        src={item.coverUrl}
                        alt={item.title}
                        fill
                        sizes="200px"
                        className={styles.coverImg}
                      />
                    ) : (
                      <div className={styles.coverFallback}>
                        <span className={styles.coverStar} aria-hidden="true">✦</span>
                        <p className={styles.coverEdition}>{item.edition}</p>
                        <h3 className={styles.coverTitle}>{item.title}</h3>
                        <p className={styles.coverAuthor}>{item.author}</p>
                      </div>
                    )}
                  </div>
                  {!isExpanded && (
                    <div className={styles.collapsedCaption}>
                      <p className={styles.captionTitle}>{item.title}</p>
                      {item.subtitle && <p className={styles.captionSubtitle}>{item.subtitle}</p>}
                      <p className={styles.captionAuthor}>{item.author}</p>
                    </div>
                  )}
                </button>

                {/* Horizontal Expand/Collapse Editorial Drawer */}
                <div className={styles.drawer} aria-hidden={!isExpanded}>
                  <div className={styles.drawerInner}>
                    <div className={styles.drawerTop}>
                      <span className={styles.drawerEyebrow}>{item.edition}</span>
                      <button
                        type="button"
                        className={styles.closeBtn}
                        onClick={() => setExpandedId(null)}
                        aria-label={`Close ${item.title} details`}
                      >
                        <X size={16} />
                      </button>
                    </div>

                    <h3 className={styles.drawerTitle}>{item.title}</h3>
                    {item.subtitle && <p className={styles.drawerSubtitle}>{item.subtitle}</p>}
                    <p className={styles.drawerAuthor}>By {item.author}</p>

                    <p className={styles.drawerDesc}>{item.shortDescription}</p>

                    {(item.priceLkr !== null || item.priceUsd !== null) && (
                      <p className={styles.drawerPrice}>
                        {item.priceLkr !== null ? formatCurrency(item.priceLkr, "LKR") : ""}
                        {item.priceLkr !== null && item.priceUsd !== null ? " • " : ""}
                        {item.priceUsd !== null ? formatCurrency(item.priceUsd, "USD") : ""}
                      </p>
                    )}

                    <div className={styles.drawerActions}>
                      {item.isPlaceholder ? (
                        <Button href="/admin/books" variant="primary" size="sm">
                          <Plus size={14} /> Add Book Now
                        </Button>
                      ) : (
                        <>
                          <Button href={`/read/${item.slug}`} variant="primary" size="sm">
                            <BookOpen size={14} /> Read Now
                          </Button>
                          <Button
                            type="button"
                            variant={isFav ? "secondary" : "outline"}
                            size="sm"
                            onClick={() => toggleFavourite(item)}
                          >
                            <Heart
                              size={14}
                              fill={isFav ? "#D96B6B" : "none"}
                              color={isFav ? "#D96B6B" : "currentColor"}
                            />
                            {isFav ? "Favourited" : "Favourite"}
                          </Button>
                          <Link href={`/books/${item.slug}`} className={styles.detailsLink}>
                            Details <ArrowRight size={13} />
                          </Link>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
