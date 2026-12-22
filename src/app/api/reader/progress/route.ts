import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import { readingProgressSchema } from "@/lib/validation/reader";

export async function POST(request: NextRequest) {
  if (!getSupabasePublicEnv().isConfigured) {
    return NextResponse.json({ data: { persisted: false } }, { status: 200 });
  }

  const user = await getCurrentUserContext();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Sign in to persist reading progress." } },
      { status: 401 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid JSON body." } },
      { status: 400 },
    );
  }

  const parsed = readingProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid progress payload." } },
      { status: 400 },
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.from("reading_progress").upsert(
    {
      reader_id: user.id,
      book_id: parsed.data.bookId,
      current_chapter_number: parsed.data.currentChapterNumber,
      scroll_offset: parsed.data.scrollOffset,
      percent_complete: parsed.data.percentComplete,
      last_read_at: new Date().toISOString(),
    },
    { onConflict: "reader_id,book_id" },
  );

  if (error) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: error.message } },
      { status: 500 },
    );
  }

  return NextResponse.json({ data: { persisted: true } }, { status: 200 });
}
