export const FXEngine = {
  rates: { INR: 1, USD: 83.5, EUR: 91.2, GBP: 106.4, SGD: 62.1, AED: 22.7 } as Record<string, number>,

  toBase(amount: number, currency: string): number {
    return amount * (this.rates[currency] ?? 1);
  },

  fromBase(amount: number, currency: string): number {
    return amount / (this.rates[currency] ?? 1);
  },

  convert(amount: number, from: string, to: string): number {
    return this.fromBase(this.toBase(amount, from), to);
  },

  fxGainLoss(
    invoiceAmt: number,
    invoiceCurrency: string,
    paymentAmt: number,
    paymentCurrency: string
  ): number {
    return (
      this.toBase(paymentAmt, paymentCurrency) -
      this.toBase(invoiceAmt, invoiceCurrency)
    );
  },
};