import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import {
  formatPayHereAmount,
  getPayHereConfig,
  verifyPayHereIpnSignature,
} from "@/lib/payments/payhere";
import { calculateRoyaltySplit } from "@/services/royalties/engine";
import type { CurrencyCode } from "@/types/domain";

/**
 * PayHere Server-to-Server Instant Payment Notification (IPN) Webhook.
 *
 * SECURITY GUARANTEES:
 * 1. Verifies merchant_id, exact MD5 signature (constant-time), order_id, amount, and currency.
 * 2. Enforces strict idempotency on gateway_payment_id so duplicate IPNs never create duplicate records.
 * 3. Only verified status_code === "2" grants purchase entitlements and posts royalty_ledger entries.
 * 4. Failed/cancelled payments NEVER grant entitlements.
 */
export async function POST(request: NextRequest) {
  if (!getSupabasePublicEnv().isConfigured) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 503 });
  }

  const payhere = getPayHereConfig();
  if (!payhere.isConfigured) {
    return NextResponse.json({ error: "PayHere not configured" }, { status: 503 });
  }

  const formData = await request.formData();
  const merchantId = String(formData.get("merchant_id") ?? "");
  const orderNumber = String(formData.get("order_id") ?? "");
  const paymentId = String(formData.get("payment_id") ?? "");
  const payhereAmount = String(formData.get("payhere_amount") ?? "");
  const payhereCurrency = String(formData.get("payhere_currency") ?? "");
  const statusCode = String(formData.get("status_code") ?? "");
  const md5sig = String(formData.get("md5sig") ?? "");
  const method = String(formData.get("method") ?? "");

  if (!merchantId || !orderNumber || !paymentId || !payhereAmount || !payhereCurrency || !md5sig) {
    return NextResponse.json({ error: "Missing required PayHere IPN fields" }, { status: 400 });
  }

  // 1. Verify merchant ID
  if (merchantId !== payhere.merchantId) {
    return NextResponse.json({ error: "Merchant ID mismatch" }, { status: 403 });
  }

  // 2. Verify MD5 signature
  const signatureValid = verifyPayHereIpnSignature({
    merchantId,
    merchantSecret: payhere.merchantSecret,
    orderId: orderNumber,
    payhereAmount,
    payhereCurrency,
    statusCode,
    receivedMd5Sig: md5sig,
  });

  if (!signatureValid) {
    return NextResponse.json({ error: "Invalid PayHere signature" }, { status: 403 });
  }

  const admin = createSupabaseAdminClient();

  // 3. Look up order & verify amount + currency integrity
  const { data: order } = await admin
    .from("orders")
    .select("id, order_number, reader_id, currency, total_amount, status")
    .eq("order_number", orderNumber)
    .maybeSingle();

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const expectedAmount = formatPayHereAmount(Number(order.total_amount));
  if (expectedAmount !== Number(payhereAmount).toFixed(2) || order.currency !== payhereCurrency) {
    return NextResponse.json({ error: "Order amount or currency mismatch" }, { status: 400 });
  }

  // 4. Idempotency check on gateway_payment_id
  const { data: existingPayment } = await admin
    .from("payments")
    .select("id, status, status_code")
    .eq("gateway_payment_id", paymentId)
    .maybeSingle();

  if (existingPayment && existingPayment.status_code === statusCode) {
    return NextResponse.json({ status: "duplicate_ignored" }, { status: 200 });
  }

  const rawPayload: Record<string, string> = {};
  formData.forEach((v, k) => {
    rawPayload[k] = String(v);
  });

  const paymentStatusMap: Record<string, string> = {
    "2": "succeeded",
    "0": "initiated",
    "-1": "cancelled",
    "-2": "failed",
    "-3": "chargeback",
  };
  const orderStatusMap: Record<string, string> = {
    "2": "paid",
    "0": "pending",
    "-1": "cancelled",
    "-2": "failed",
    "-3": "chargeback",
  };

  const nextPaymentStatus = paymentStatusMap[statusCode] ?? "failed";
  const nextOrderStatus = orderStatusMap[statusCode] ?? "failed";

  // Read configured PayHere gateway fee %
  const { data: feeSetting } = await admin
    .from("site_settings")
    .select("value")
    .eq("key", "commerce.payhere_fee_pct")
    .maybeSingle();
  const gatewayFeePct = Number(feeSetting?.value ?? 3.3);
  const gatewayFee = Number(((Number(payhereAmount) * gatewayFeePct) / 100).toFixed(2));

  // Upsert verified payment record
  if (existingPayment) {
    await admin
      .from("payments")
      .update({
        status: nextPaymentStatus,
        status_code: statusCode,
        gateway_fee: gatewayFee,
        method,
        md5sig_verified: true,
        raw_payload: rawPayload,
        processed_at: new Date().toISOString(),
      })
      .eq("id", existingPayment.id);
  } else {
    await admin.from("payments").insert({
      order_id: order.id,
      gateway: "payhere",
      gateway_payment_id: paymentId,
      merchant_id: merchantId,
      status: nextPaymentStatus,
      status_code: statusCode,
      amount: Number(payhereAmount),
      currency: order.currency,
      gateway_fee: gatewayFee,
      method,
      md5sig_verified: true,
      raw_payload: rawPayload,
      processed_at: new Date().toISOString(),
    });
  }

  // Update order status
  await admin
    .from("orders")
    .update({
      status: nextOrderStatus,
      paid_at: statusCode === "2" ? new Date().toISOString() : undefined,
    })
    .eq("id", order.id);

  // 5. Grant entitlements & post royalty ledger ONLY on verified success (status_code === "2")
  if (statusCode === "2" && order.status !== "paid") {
    const { data: items } = await admin
      .from("order_items")
      .select("id, book_id, unit_price, currency")
      .eq("order_id", order.id);

    for (const item of items ?? []) {
      await admin.from("entitlements").upsert(
        {
          reader_id: order.reader_id,
          book_id: item.book_id,
          order_id: order.id,
          status: "active",
          granted_at: new Date().toISOString(),
        },
        { onConflict: "reader_id,book_id" },
      );

      // Post multi-author royalty ledger entries
      const { data: activeAgreements } = await admin
        .from("royalty_agreements")
        .select("id, author_id, platform_share_pct, author_pool_share_pct")
        .eq("book_id", item.book_id)
        .eq("status", "active");

      if (activeAgreements && activeAgreements.length > 0) {
        try {
          const splits = calculateRoyaltySplit({
            grossAmount: Number(item.unit_price),
            currency: item.currency as CurrencyCode,
            gatewayFeePct,
            agreements: activeAgreements.map((ag) => ({
              agreementId: ag.id,
              authorId: ag.author_id,
              platformSharePct: Number(ag.platform_share_pct),
              authorPoolSharePct: Number(ag.author_pool_share_pct),
            })),
          });

          for (const split of splits) {
            await admin.from("royalty_ledger").insert({
              agreement_id: split.agreementId,
              order_id: order.id,
              order_item_id: item.id,
              book_id: item.book_id,
              author_id: split.authorId,
              entry_type: "sale",
              currency: split.currency,
              gross_amount: split.grossAmount,
              gateway_fee: split.gatewayFee,
              deductions: split.deductions,
              net_distributable: split.netDistributable,
              platform_share_pct: split.platformSharePct,
              platform_amount: split.platformAmount,
              author_share_pct: split.authorSharePct,
              author_amount: split.authorAmount,
              settlement_status: "pending",
            });
          }
        } catch (err) {
          console.error("[Yuverse Royalties] Failed to post ledger split:", err);
        }
      }
    }

    await admin.from("notifications").insert({
      recipient_id: order.reader_id,
      type: "order.paid",
      title: "Your Yuverse Edition Is Unlocked",
      body: `Order ${order.order_number} has been verified. Your book is now available in My Library.`,
      action_url: "/reader/library",
    });
  }

  // 6. On chargeback (-3), revoke entitlement
  if (statusCode === "-3") {
    await admin
      .from("entitlements")
      .update({
        status: "revoked",
        revoked_at: new Date().toISOString(),
        revocation_reason: "payment_chargeback",
      })
      .eq("order_id", order.id);
  }

  return NextResponse.json({ status: "processed" }, { status: 200 });
}
