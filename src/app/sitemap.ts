import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/supabase/env";
import {
  getPublicAuthors,
  getPublicCatalogue,
  getPublicSeriesList,
  getPublicUniverses,
} from "@/services/public/queries";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getAppUrl();
  const staticPaths = [
    "",
    "/catalogue",
    "/authors",
    "/universes",
    "/series",
    "/about",
    "/contact",
    "/submissions",
    "/privacy",
    "/terms",
  ];

  const [{ books }, authors, universes, series] = await Promise.all([
    getPublicCatalogue({ pageSize: 100 }),
    getPublicAuthors(),
    getPublicUniverses(),
    getPublicSeriesList(),
  ]);

  return [
    ...staticPaths.map((p) => ({
      url: `${baseUrl}${p}`,
      lastModified: new Date(),
    })),
    ...books.map((b) => ({
      url: `${baseUrl}/books/${b.slug}`,
      lastModified: b.published_at ? new Date(b.published_at) : new Date(),
    })),
    ...authors.map((a) => ({
      url: `${baseUrl}/authors/${a.slug}`,
      lastModified: new Date(),
    })),
    ...universes.map((u) => ({
      url: `${baseUrl}/universes/${u.slug}`,
      lastModified: new Date(),
    })),
    ...series.map((s) => ({
      url: `${baseUrl}/series/${s.slug}`,
      lastModified: new Date(),
    })),
  ];
}
