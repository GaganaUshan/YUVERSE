import crypto from "crypto";
import type { CurrencyCode } from "@/types/domain";

export interface PayHereConfig {
  merchantId: string;
  merchantSecret: string;
  env: "sandbox" | "live";
  checkoutUrl: string;
  isConfigured: boolean;
}

export function getPayHereConfig(): PayHereConfig {
  if (typeof window !== "undefined") {
    throw new Error("SECURITY VIOLATION: PayHere secret configuration is server-only.");
  }

  const merchantId = process.env.PAYHERE_MERCHANT_ID ?? "";
  const merchantSecret = process.env.PAYHERE_MERCHANT_SECRET ?? "";
  const env = process.env.PAYHERE_ENV === "live" ? "live" : "sandbox";
  const checkoutUrl =
    env === "live"
      ? "https://www.payhere.lk/pay/checkout"
      : "https://sandbox.payhere.lk/pay/checkout";

  const isConfigured =
    merchantId.length > 0 &&
    !merchantId.includes("your-payhere") &&
    merchantSecret.length > 0 &&
    !merchantSecret.includes("your-payhere");

  return { merchantId, merchantSecret, env, checkoutUrl, isConfigured };
}

export function md5Upper(input: string): string {
  return crypto.createHash("md5").update(input, "utf8").digest("hex").toUpperCase();
}

export function formatPayHereAmount(amount: number): string {
  return amount.toFixed(2);
}

/**
 * Official PayHere Checkout Hash:
 * UPPER(MD5(merchant_id + order_id + amount_formatted + currency + UPPER(MD5(merchant_secret))))
 */
export function generatePayHereCheckoutHash(params: {
  merchantId: string;
  merchantSecret: string;
  orderNumber: string;
  amount: number;
  currency: CurrencyCode;
}): string {
  const secretHash = md5Upper(params.merchantSecret);
  const raw =
    params.merchantId +
    params.orderNumber +
    formatPayHereAmount(params.amount) +
    params.currency +
    secretHash;
  return md5Upper(raw);
}

/**
 * Official PayHere IPN Notification md5sig verification with constant-time compare:
 * UPPER(MD5(merchant_id + order_id + payhere_amount + payhere_currency + status_code + UPPER(MD5(merchant_secret))))
 */
export function verifyPayHereIpnSignature(params: {
  merchantId: string;
  merchantSecret: string;
  orderId: string;
  payhereAmount: string;
  payhereCurrency: string;
  statusCode: string;
  receivedMd5Sig: string;
}): boolean {
  const secretHash = md5Upper(params.merchantSecret);
  const expected = md5Upper(
    params.merchantId +
      params.orderId +
      params.payhereAmount +
      params.payhereCurrency +
      params.statusCode +
      secretHash,
  );

  const expectedBuf = Buffer.from(expected, "utf8");
  const receivedBuf = Buffer.from(params.receivedMd5Sig.trim().toUpperCase(), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}
