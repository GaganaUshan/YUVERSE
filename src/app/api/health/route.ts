import { NextResponse } from "next/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";

export async function GET() {
  const supabase = getSupabasePublicEnv();

  return NextResponse.json(
    {
      status: "ok",
      service: "yuverse",
      environment: process.env.NEXT_PUBLIC_APP_ENV ?? "development",
      integrations: {
        supabaseConfigured: supabase.isConfigured,
        cloudinaryConfigured: Boolean(process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME),
        payhereMode: process.env.PAYHERE_ENV ?? "sandbox",
      },
      timestamp: new Date().toISOString(),
    },
    { status: 200 },
  );
}
