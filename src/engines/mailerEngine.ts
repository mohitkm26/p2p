export interface Mail {
  id: string;
  type: string;
  to: string;
  subject: string;
  body: string;
  status: "SENT" | "FAILED" | "PENDING";
  ts: string;
}

type TemplateData = Record<string, string>;

const uid = () => Math.random().toString(36).slice(2, 8).toUpperCase();

export const MailerEngine = {
  templates: {
    INVOICE_SUBMITTED: (d: TemplateData) => ({
      to: d.approver,
      subject: `[Action Required] Invoice ${d.invoiceId} pending approval`,
      body: `Invoice ${d.invoiceId} for ${d.vendor} ₹${d.amount} submitted by ${d.submitter}. Please review within 2 business days.`,
    }),
    INVOICE_APPROVED: (d: TemplateData) => ({
      to: "finance@acme.com",
      subject: `Invoice ${d.invoiceId} fully approved`,
      body: `${d.invoiceId} passed all approval levels and is ready for inclusion in the next payment batch.`,
    }),
    PAYMENT_DONE: (d: TemplateData) => ({
      to: d.vendorEmail,
      subject: `Payment Advice — ${d.amount}`,
      body: `Dear ${d.vendor}, your payment of ${d.amount} via ${d.mode} has been processed. UTR: ${d.utr}. Value Date: ${d.date}.`,
    }),
    BANK_CHANGE_ALERT: (d: TemplateData) => ({
      to: "cfo@acme.com,audit@acme.com",
      subject: `🚨 Bank Details Changed — ${d.vendor}`,
      body: `Bank account updated for ${d.vendor} (ID: ${d.vendorId}). 48-hour payment hold activated. CFO re-approval required before any payment.`,
    }),
    HIGH_RISK_VENDOR: (d: TemplateData) => ({
      to: "cfo@acme.com",
      subject: `⚠️ High-Risk Vendor Payment: ${d.vendor}`,
      body: `A payment of ${d.amount} has been initiated for high-risk vendor ${d.vendor}. Mandatory CFO review before execution.`,
    }),
    MSME_OVERDUE: (d: TemplateData) => ({
      to: "finance@acme.com",
      subject: `⚠️ MSMED Compliance Alert: ${d.vendor}`,
      body: `Invoice ${d.invoiceId} for MSME vendor ${d.vendor} is overdue by ${d.days} days. MSMED Act mandates payment within 45 days.`,
    }),
    ADVANCE_APPROVED: (d: TemplateData) => ({
      to: d.vendorEmail || "vendor@external.com",
      subject: `Advance Request Approved — ${d.amount}`,
      body: `Your advance of ${d.amount} has been approved and will be processed in the next payment batch.`,
    }),
  } as Record<string, (d: TemplateData) => { to: string; subject: string; body: string }>,

  trigger(type: string, data: TemplateData): Mail | null {
    const tpl = this.templates[type];
    if (!tpl) return null;
    const msg = tpl(data);
    return {
      id: "MAIL-" + uid(),
      type,
      ts: new Date().toISOString(),
      ...msg,
      status: "SENT",
    };
  },
};