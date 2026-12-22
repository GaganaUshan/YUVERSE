import type { CurrencyCode } from "@/types/domain";

export interface RoyaltyAgreementSlice {
  agreementId: string;
  authorId: string;
  platformSharePct: number;
  authorPoolSharePct: number;
}

export interface ComputedRoyaltyLedgerRow {
  agreementId: string;
  authorId: string;
  currency: CurrencyCode;
  grossAmount: number;
  gatewayFee: number;
  deductions: number;
  netDistributable: number;
  platformSharePct: number;
  platformAmount: number;
  authorSharePct: number;
  authorAmount: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Computes exact 2-decimal multi-author royalty ledger splits for a verified sale.
 * Validates that author pool shares total exactly 100.00% before distribution.
 */
export function calculateRoyaltySplit(params: {
  grossAmount: number;
  currency: CurrencyCode;
  gatewayFeePct: number;
  deductions?: number;
  agreements: RoyaltyAgreementSlice[];
}): ComputedRoyaltyLedgerRow[] {
  if (params.agreements.length === 0) {
    return [];
  }

  const totalAuthorPoolPct = round2(
    params.agreements.reduce((sum, a) => sum + a.authorPoolSharePct, 0),
  );
  if (totalAuthorPoolPct !== 100) {
    throw new Error(
      `Invalid royalty configuration: author pool shares total ${totalAuthorPoolPct}% instead of 100%.`,
    );
  }

  const gatewayFee = round2((params.grossAmount * params.gatewayFeePct) / 100);
  const deductions = round2(params.deductions ?? 0);
  const netDistributable = round2(Math.max(0, params.grossAmount - gatewayFee - deductions));

  return params.agreements.map((ag) => {
    const platformAmount = round2((netDistributable * ag.platformSharePct) / 100);
    const totalAuthorPoolAmount = round2(netDistributable - platformAmount);
    const authorAmount = round2((totalAuthorPoolAmount * ag.authorPoolSharePct) / 100);

    return {
      agreementId: ag.agreementId,
      authorId: ag.authorId,
      currency: params.currency,
      grossAmount: round2(params.grossAmount),
      gatewayFee,
      deductions,
      netDistributable,
      platformSharePct: ag.platformSharePct,
      platformAmount,
      authorSharePct: ag.authorPoolSharePct,
      authorAmount,
    };
  });
}
