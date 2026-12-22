import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OnlineReader } from "@/components/reader/OnlineReader";
import { getReaderBookSession } from "@/services/reader/queries";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const session = await getReaderBookSession(slug);
  return {
    title: session ? `Read — ${session.title}` : "Reader",
  };
}

export default async function OnlineReaderPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getReaderBookSession(slug);
  if (!session) notFound();

  return <OnlineReader session={session} />;
}
