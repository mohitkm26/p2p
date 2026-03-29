const uid = () => Math.random().toString(36).slice(2, 9).toUpperCase();

export interface JournalLine {
  ac: string;
  dr: number;
  cr: number;
}

export type EntryType =
  | "INVOICE" | "PAYMENT" | "ADVANCE" | "ADV_ADJUST"
  | "CREDIT_NOTE" | "CN_APPLY" | "FX_GAIN" | "FX_LOSS";

export interface LedgerEntry {
  id: string;
  type: EntryType;
  vendorId: string;
  amount: number;
  currency: string;
  ref: string;
  description: string;
  ts: string;
  posted: boolean;
  lines?: JournalLine[];
}

export interface Ledger {
  entries: LedgerEntry[];
}

export interface VendorBalance {
  vendorId: string;
  totalAP: number;
  totalPaid: number;
  advances: number;
  creditNotes: number;
  netBalance: number;
}

export const LedgerEngine = {
  postEntry(
    ledger: Ledger,
    entry: Omit<LedgerEntry, "id" | "ts" | "posted">
  ): Ledger {
    const e: LedgerEntry = {
      ...entry,
      id: "JE-" + uid(),
      ts: new Date().toISOString(),
      posted: true,
    };
    return { ...ledger, entries: [e, ...ledger.entries] };
  },

  getVendorBalance(ledger: Ledger, vendorId: string): VendorBalance {
    const entries = ledger.entries.filter(e => e.vendorId === vendorId);
    let ap = 0, paid = 0, advances = 0, creditNotes = 0;

    entries.forEach(e => {
      if (e.type === "INVOICE")     ap          += e.amount;
      if (e.type === "PAYMENT")     paid         += e.amount;
      if (e.type === "ADVANCE")     advances     += e.amount;
      if (e.type === "CREDIT_NOTE") creditNotes  += e.amount;
      if (e.type === "ADV_ADJUST")  advances     -= e.amount;
      if (e.type === "CN_APPLY")    creditNotes  -= e.amount;
    });

    return {
      vendorId,
      totalAP: ap,
      totalPaid: paid,
      advances,
      creditNotes,
      netBalance: ap - paid - advances - creditNotes,
    };
  },

  buildJournalLines(
    type: EntryType,
    amount: number,
    gst: number,
    tds: number,
    glCode: string
  ): JournalLine[] {
    const map: Partial<Record<EntryType, JournalLine[]>> = {
      INVOICE: [
        { ac: `${glCode} — Expense`,       dr: amount,        cr: 0 },
        { ac: "2601 — GST Input",           dr: gst || 0,     cr: 0 },
        ...(tds > 0 ? [{ ac: "2401 — TDS Payable", dr: 0, cr: tds }] : []),
        { ac: "2001 — Accounts Payable",   dr: 0,             cr: amount + (gst || 0) - tds },
      ],
      PAYMENT: [
        { ac: "2001 — Accounts Payable",   dr: amount,        cr: 0 },
        { ac: "1001 — Bank Account",        dr: 0,             cr: amount },
      ],
      ADVANCE: [
        { ac: "1301 — Advance to Vendor",  dr: amount,        cr: 0 },
        { ac: "1001 — Bank Account",        dr: 0,             cr: amount },
      ],
      ADV_ADJUST: [
        { ac: "2001 — Accounts Payable",   dr: amount,        cr: 0 },
        { ac: "1301 — Advance to Vendor",  dr: 0,             cr: amount },
      ],
      CREDIT_NOTE: [
        { ac: "2001 — Accounts Payable",   dr: amount,        cr: 0 },
        { ac: `${glCode} — Expense`,        dr: 0,             cr: amount - (gst || 0) },
        { ac: "2601 — GST Input",           dr: 0,             cr: gst || 0 },
      ],
    };
    return map[type] || [];
  },
};