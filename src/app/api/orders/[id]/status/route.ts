import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext } from "@/lib/permissions/rbac";

const uuidSchema = z.string().uuid();

/**
 * Read-only order status endpoint polled by /checkout/success.
 * Never mutates order or entitlement state.
 */
export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!getSupabasePublicEnv().isConfigured) {
    return NextResponse.json({ error: { code: "NOT_CONFIGURED" } }, { status: 503 });
  }

  const user = await getCurrentUserContext();
  if (!user) {
    return NextResponse.json({ error: { code: "UNAUTHORIZED" } }, { status: 401 });
  }

  const { id } = await context.params;
  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR" } }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  const { data: order } = await supabase
    .from("orders")
    .select("id, order_number, currency, total_amount, status, paid_at")
    .eq("id", id)
    .eq("reader_id", user.id)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
  }

  return NextResponse.json({ data: order }, { status: 200 });
}
