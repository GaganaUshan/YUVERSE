import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookDetailStage } from "@/components/books/BookDetailStage";
import { getPublicBookBySlug } from "@/services/public/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { book } = await getPublicBookBySlug(slug);
  if (!book) return { title: "Publication Not Found" };
  return {
    title: book.seo_title || book.title,
    description: book.seo_description || book.short_description || undefined,
  };
}

export default async function BookDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { book, reviews, characters, moreByAuthor } = await getPublicBookBySlug(slug);

  if (!book) notFound();

  return (
    <BookDetailStage
      book={book}
      reviews={reviews}
      characters={characters}
      moreByAuthor={moreByAuthor}
    />
  );
}
