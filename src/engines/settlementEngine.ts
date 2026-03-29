export interface SettlementStep {
  type: "CREDIT_NOTE" | "ADVANCE" | "CASH";
  refId?: string;
  amount: number;
  description: string;
}

export interface Settlement {
  invoiceId: string;
  vendorId: string;
  totalSettled: number;
  steps: SettlementStep[];
  cashRequired: number;
}

export const SettlementEngine = {
  settle(
    invoice: any,
    advances: any[],
    creditNotes: any[],
    partialAmt?: number
  ): Settlement {
    let remaining = partialAmt ?? invoice.net;
    const steps: SettlementStep[] = [];

    // Priority 1 — Credit Notes
    const vendorCNs = creditNotes.filter(
      c => c.vendorId === invoice.vendorId && c.status === "ACTIVE" && c.remaining > 0
    );
    for (const cn of vendorCNs) {
      if (remaining <= 0) break;
      const apply = Math.min(cn.remaining, remaining);
      steps.push({ type: "CREDIT_NOTE", refId: cn.id, amount: apply, description: `Credit note ${cn.id} applied` });
      remaining -= apply;
    }

    // Priority 2 — Advances
    const vendorAdvs = advances.filter(
      a => a.vendorId === invoice.vendorId && a.paymentStatus === "PAID" && a.remainingBalance > 0
    );
    for (const adv of vendorAdvs) {
      if (remaining <= 0) break;
      const apply = Math.min(adv.remainingBalance, remaining);
      steps.push({ type: "ADVANCE", refId: adv.id, amount: apply, description: `Advance ${adv.id} adjusted` });
      remaining -= apply;
    }

    // Priority 3 — Cash
    if (remaining > 0)
      steps.push({ type: "CASH", amount: remaining, description: "Net cash payment to vendor" });

    return {
      invoiceId: invoice.id,
      vendorId: invoice.vendorId,
      totalSettled: partialAmt ?? invoice.net,
      steps,
      cashRequired: remaining > 0 ? remaining : 0,
    };
  },

  checkOverAdjust(invoice: any, totalAdjusted: number): boolean {
    return totalAdjusted > invoice.net;
  },

  validateIdempotency(batches: any[], idempotencyKey: string): boolean {
    return !batches.some(
      b => b.idempotencyKey === idempotencyKey && b.status === "PAID"
    );
  },
};