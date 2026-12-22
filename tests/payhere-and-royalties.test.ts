import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatPayHereAmount,
  generatePayHereCheckoutHash,
  md5Upper,
  verifyPayHereIpnSignature,
} from "../src/lib/payments/payhere.ts";
import { calculateRoyaltySplit } from "../src/services/royalties/engine.ts";

describe("PayHere Cryptographic Signing & IPN Verification", () => {
  const merchantId = "1211149";
  const merchantSecret = "test_sandbox_secret_yuverse";
  const orderNumber = "YUV-2026-A1B2C3D4";

  it("generates uppercase MD5 checkout hash matching PayHere specification", () => {
    const hash = generatePayHereCheckoutHash({
      merchantId,
      merchantSecret,
      orderNumber,
      amount: 2450,
      currency: "LKR",
    });

    const expected = md5Upper(
      merchantId + orderNumber + "2450.00" + "LKR" + md5Upper(merchantSecret),
    );
    assert.equal(hash, expected);
    assert.equal(hash.length, 32);
  });

  it("verifies a valid PayHere IPN md5sig and rejects tampered payloads", () => {
    const validSig = md5Upper(
      merchantId + orderNumber + "2450.00" + "LKR" + "2" + md5Upper(merchantSecret),
    );

    assert.equal(
      verifyPayHereIpnSignature({
        merchantId,
        merchantSecret,
        orderId: orderNumber,
        payhereAmount: "2450.00",
        payhereCurrency: "LKR",
        statusCode: "2",
        receivedMd5Sig: validSig,
      }),
      true,
    );

    // Tampered amount must fail
    assert.equal(
      verifyPayHereIpnSignature({
        merchantId,
        merchantSecret,
        orderId: orderNumber,
        payhereAmount: "1.00",
        payhereCurrency: "LKR",
        statusCode: "2",
        receivedMd5Sig: validSig,
      }),
      false,
    );

    // Tampered status code must fail
    assert.equal(
      verifyPayHereIpnSignature({
        merchantId,
        merchantSecret,
        orderId: orderNumber,
        payhereAmount: "2450.00",
        payhereCurrency: "LKR",
        statusCode: "-2",
        receivedMd5Sig: validSig,
      }),
      false,
    );
  });

  it("formats PayHere currency amounts strictly to two decimal places", () => {
    assert.equal(formatPayHereAmount(2450), "2450.00");
    assert.equal(formatPayHereAmount(8.99), "8.99");
  });
});

describe("Multi-Author Royalty Split Engine", () => {
  it("calculates single-author LKR royalties with exact 2-decimal precision", () => {
    const rows = calculateRoyaltySplit({
      grossAmount: 2450,
      currency: "LKR",
      gatewayFeePct: 3.3,
      agreements: [
        {
          agreementId: "ag-1",
          authorId: "auth-1",
          platformSharePct: 30,
          authorPoolSharePct: 100,
        },
      ],
    });

    assert.equal(rows.length, 1);
    const row = rows[0]!;
    assert.equal(row.gatewayFee, 80.85);
    assert.equal(row.netDistributable, 2369.15);
    assert.equal(row.platformAmount, 710.75);
    assert.equal(row.authorAmount, 1658.4);
  });

  it("splits multi-author USD royalties accurately across 60/40 co-authors", () => {
    const rows = calculateRoyaltySplit({
      grossAmount: 10,
      currency: "USD",
      gatewayFeePct: 3.3,
      agreements: [
        { agreementId: "ag-1", authorId: "auth-1", platformSharePct: 30, authorPoolSharePct: 60 },
        { agreementId: "ag-2", authorId: "auth-2", platformSharePct: 30, authorPoolSharePct: 40 },
      ],
    });

    assert.equal(rows.length, 2);
    // Net = 10 - 0.33 = 9.67; Platform 30% = 2.90; Author pool = 6.77
    assert.equal(rows[0]!.authorAmount, 4.06);
    assert.equal(rows[1]!.authorAmount, 2.71);
    assert.equal(Number((rows[0]!.authorAmount + rows[1]!.authorAmount).toFixed(2)), 6.77);
  });

  it("rejects royalty configurations whose author pool shares do not total 100%", () => {
    assert.throws(
      () =>
        calculateRoyaltySplit({
          grossAmount: 2450,
          currency: "LKR",
          gatewayFeePct: 3.3,
          agreements: [
            { agreementId: "ag-1", authorId: "auth-1", platformSharePct: 30, authorPoolSharePct: 50 },
            { agreementId: "ag-2", authorId: "auth-2", platformSharePct: 30, authorPoolSharePct: 30 },
          ],
        }),
      /must|total 80%/i,
    );
  });
});
