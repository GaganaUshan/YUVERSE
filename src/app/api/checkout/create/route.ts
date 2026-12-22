import crypto from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAppUrl, getSupabasePublicEnv } from "@/lib/supabase/env";
import { getCurrentUserContext } from "@/lib/permissions/rbac";
import {
  formatPayHereAmount,
  generatePayHereCheckoutHash,
  getPayHereConfig,
} from "@/lib/payments/payhere";
import { checkRateLimit } from "@/lib/utils/rate-limit";

const checkoutCreateSchema = z.object({
  bookId: z.string().uuid(),
  currency: z.enum(["LKR", "USD"]),
  billingName: z.string().trim().min(2).max(120).optional(),
  billingCountry: z.string().trim().min(2).max(80).optional(),
});

export async function POST(request: NextRequest) {
  if (!getSupabasePublicEnv().isConfigured) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_CONFIGURED",
          message:
            "Supabase credentials are not configured in .env.local. Configure Supabase and PayHere Sandbox credentials to initiate checkout.",
        },
      },
      { status: 503 },
    );
  }

  const user = await getCurrentUserContext();
  if (!user) {
    return NextResponse.json(
      { error: { code: "UNAUTHORIZED", message: "Please sign in to purchase digital editions." } },
      { status: 401 },
    );
  }

  const rate = checkRateLimit(`checkout:${user.id}`, 10, 10 * 60 * 1000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: { code: "RATE_LIMITED", message: "Too many checkout requests. Please wait." } },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid JSON payload." } },
      { status: 400 },
    );
  }

  const parsed = checkoutCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid checkout parameters." } },
      { status: 400 },
    );
  }

  const payhere = getPayHereConfig();
  if (!payhere.isConfigured) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_CONFIGURED",
          message:
            "PayHere Sandbox credentials are not configured yet. Add PAYHERE_MERCHANT_ID and PAYHERE_MERCHANT_SECRET to .env.local.",
        },
      },
      { status: 503 },
    );
  }

  const admin = createSupabaseAdminClient();

  // Verify book is published & fetch active price for selected currency
  const { data: book } = await admin
    .from("books")
    .select("id, title, slug, status")
    .eq("id", parsed.data.bookId)
    .eq("status", "published")
    .is("deleted_at", null)
    .maybeSingle();

  if (!book) {
    return NextResponse.json(
      { error: { code: "NOT_FOUND", message: "Publication is not available for purchase." } },
      { status: 404 },
    );
  }

  // Prevent duplicate purchase if reader already holds active entitlement
  const { data: existingEntitlement } = await admin
    .from("entitlements")
    .select("id")
    .eq("reader_id", user.id)
    .eq("book_id", book.id)
    .eq("status", "active")
    .maybeSingle();

  if (existingEntitlement) {
    return NextResponse.json(
      {
        error: {
          code: "CONFLICT",
          message: "You already own this edition. Open it in My Library.",
        },
      },
      { status: 409 },
    );
  }

  const { data: priceRow } = await admin
    .from("book_prices")
    .select("amount, currency")
    .eq("book_id", book.id)
    .eq("currency", parsed.data.currency)
    .eq("is_active", true)
    .maybeSingle();

  if (!priceRow) {
    return NextResponse.json(
      {
        error: {
          code: "NOT_FOUND",
          message: `No active ${parsed.data.currency} price is configured for this book.`,
        },
      },
      { status: 404 },
    );
  }

  const amount = Number(priceRow.amount);
  const suffix = crypto.randomBytes(4).toString("hex").toUpperCase();
  const orderNumber = `YUV-${new Date().getFullYear()}-${suffix}`;
  const billingName = parsed.data.billingName || user.profile?.full_name || "Yuverse Reader";
  const billingCountry = parsed.data.billingCountry || "Sri Lanka";

  const { data: order, error: orderErr } = await admin
    .from("orders")
    .insert({
      order_number: orderNumber,
      reader_id: user.id,
      currency: parsed.data.currency,
      subtotal_amount: amount,
      discount_amount: 0,
      total_amount: amount,
      status: "pending",
      billing_name: billingName,
      billing_email: user.email,
      billing_country: billingCountry,
    })
    .select("id, order_number")
    .single();

  if (orderErr || !order) {
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Could not initialize order." } },
      { status: 500 },
    );
  }

  await admin.from("order_items").insert({
    order_id: order.id,
    book_id: book.id,
    book_title_snapshot: book.title,
    unit_price: amount,
    currency: parsed.data.currency,
  });

  await admin.from("payments").insert({
    order_id: order.id,
    gateway: "payhere",
    merchant_id: payhere.merchantId,
    status: "initiated",
    amount,
    currency: parsed.data.currency,
  });

  const hash = generatePayHereCheckoutHash({
    merchantId: payhere.merchantId,
    merchantSecret: payhere.merchantSecret,
    orderNumber: order.order_number,
    amount,
    currency: parsed.data.currency,
  });

  const appUrl = getAppUrl();
  const nameParts = billingName.trim().split(/\s+/);
  const firstName = nameParts[0] || "Reader";
  const lastName = nameParts.slice(1).join(" ") || "Yuverse";

  return NextResponse.json(
    {
      data: {
        orderId: order.id,
        orderNumber: order.order_number,
        checkoutUrl: payhere.checkoutUrl,
        payhereEnv: payhere.env,
        payhereParams: {
          merchant_id: payhere.merchantId,
          return_url: `${appUrl}/checkout/success?orderId=${order.id}&book=${book.slug}`,
          cancel_url: `${appUrl}/checkout/cancel?orderId=${order.id}&book=${book.slug}`,
          notify_url: `${appUrl}/api/payments/payhere/notify`,
          order_id: order.order_number,
          items: book.title,
          currency: parsed.data.currency,
          amount: formatPayHereAmount(amount),
          first_name: firstName,
          last_name: lastName,
          email: user.email,
          phone: "0000000000",
          address: "Digital Delivery",
          city: "Colombo",
          country: billingCountry,
          hash,
        },
      },
    },
    { status: 201 },
  );
}
