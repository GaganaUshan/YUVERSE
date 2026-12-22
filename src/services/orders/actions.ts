"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { assertServerPermission } from "@/lib/permissions/rbac";
import { recordAuditLog } from "@/lib/utils/audit";
import type { ActionResult } from "@/types/domain";

const refundSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.string().trim().min(5, "Provide a brief refund reason.").max(500),
});

const settlementSchema = z.object({
  ledgerId: z.string().uuid(),
  settlementReference: z.string().trim().min(3, "Settlement reference required.").max(120),
});

/**
 * Processes an audited refund for a paid order:
 * 1. Marks order 'refunded'
 * 2. Applies configured access policy ('commerce.refund_revokes_entitlement')
 * 3. Inserts immutable negative adjustment entries into royalty_ledger
 * 4. Logs operation in audit_logs
 */
export async function processRefundAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Supabase is not configured." };
  }

  const actor = await assertServerPermission("payments:refund");
  const parsed = refundSchema.safeParse({
    orderId: formData.get("orderId"),
    reason: formData.get("reason"),
  });
  if (!parsed.success) {
    return { success: false, message: "Valid order ID and refund reason are required." };
  }

  const admin = createSupabaseAdminClient();
  const { data: order } = await admin
    .from("orders")
    .select("id, order_number, reader_id, currency, total_amount, status")
    .eq("id", parsed.data.orderId)
    .maybeSingle();

  if (!order || order.status !== "paid") {
    return { success: false, message: "Only verified paid orders can be refunded." };
  }

  const now = new Date().toISOString();
  await admin
    .from("orders")
    .update({
      status: "refunded",
      refunded_at: now,
      refund_reason: parsed.data.reason,
    })
    .eq("id", order.id);

  // Check configured refund entitlement revocation policy
  const { data: policyRow } = await admin
    .from("site_settings")
    .select("value")
    .eq("key", "commerce.refund_revokes_entitlement")
    .maybeSingle();
  const shouldRevoke = policyRow?.value !== false;

  if (shouldRevoke) {
    await admin
      .from("entitlements")
      .update({
        status: "revoked",
        revoked_at: now,
        revocation_reason: `refund: ${parsed.data.reason}`,
      })
      .eq("order_id", order.id);
  }

  // Insert immutable negative royalty ledger adjustments for original sale entries
  const { data: saleRows } = await admin
    .from("royalty_ledger")
    .select("*")
    .eq("order_id", order.id)
    .eq("entry_type", "sale");

  for (const row of saleRows ?? []) {
    await admin.from("royalty_ledger").insert({
      agreement_id: row.agreement_id,
      order_id: row.order_id,
      order_item_id: row.order_item_id,
      book_id: row.book_id,
      author_id: row.author_id,
      entry_type: "refund_adjustment",
      currency: row.currency,
      gross_amount: -Math.abs(Number(row.gross_amount)),
      gateway_fee: 0,
      deductions: 0,
      net_distributable: -Math.abs(Number(row.net_distributable)),
      platform_share_pct: row.platform_share_pct,
      platform_amount: -Math.abs(Number(row.platform_amount)),
      author_share_pct: row.author_share_pct,
      author_amount: -Math.abs(Number(row.author_amount)),
      settlement_status: "adjusted",
    });
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "order.refunded",
    entityType: "orders",
    entityId: order.id,
    afterState: { reason: parsed.data.reason, entitlementRevoked: shouldRevoke },
  });

  revalidatePath("/admin/orders");
  revalidatePath("/admin/royalties");
  return {
    success: true,
    message: `Order ${order.order_number} refunded and royalty adjustments posted.`,
  };
}

/**
 * Validates that active/draft agreements for a book total 100.00% via PostgreSQL RPC
 * and activates them for future sales.
 */
export async function activateBookRoyaltiesAction(bookId: string): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Supabase is not configured." };
  }

  const actor = await assertServerPermission("royalties:manage");
  const admin = createSupabaseAdminClient();

  // Promote draft agreements to active, then validate 100.00% pool via DB function
  await admin
    .from("royalty_agreements")
    .update({ status: "active", effective_from: new Date().toISOString(), approved_by: actor.id })
    .eq("book_id", bookId)
    .eq("status", "draft");

  const { error: validateErr } = await admin.rpc("validate_book_royalty_agreements", {
    p_book_id: bookId,
  });

  if (validateErr) {
    // Revert back to draft if total != 100%
    await admin
      .from("royalty_agreements")
      .update({ status: "draft" })
      .eq("book_id", bookId)
      .eq("status", "active");
    return { success: false, message: validateErr.message };
  }

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "royalty_agreement.activated",
    entityType: "books",
    entityId: bookId,
  });

  revalidatePath("/admin/royalties");
  return { success: true, message: "Royalty agreements validated (100%) and activated." };
}

/**
 * Manual settlement approval by Finance Admin (no automated bank payouts).
 */
export async function settleRoyaltyEntryAction(formData: FormData): Promise<ActionResult> {
  if (!getSupabasePublicEnv().isConfigured) {
    return { success: false, message: "Supabase is not configured." };
  }

  const actor = await assertServerPermission("royalties:settle");
  const parsed = settlementSchema.safeParse({
    ledgerId: formData.get("ledgerId"),
    settlementReference: formData.get("settlementReference"),
  });

  if (!parsed.success) {
    return { success: false, message: "Settlement reference is required." };
  }

  const admin = createSupabaseAdminClient();
  const { error } = await admin
    .from("royalty_ledger")
    .update({
      settlement_status: "paid",
      settlement_reference: parsed.data.settlementReference,
      settled_at: new Date().toISOString(),
      settled_by: actor.id,
    })
    .eq("id", parsed.data.ledgerId);

  if (error) return { success: false, message: error.message };

  await recordAuditLog({
    actorId: actor.id,
    actorRole: actor.roles[0],
    action: "royalty_ledger.settled",
    entityType: "royalty_ledger",
    entityId: parsed.data.ledgerId,
    afterState: { settlementReference: parsed.data.settlementReference },
  });

  revalidatePath("/admin/royalties");
  return { success: true, message: "Settlement recorded as paid." };
}
