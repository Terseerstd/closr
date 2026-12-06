/** Display currency, set via PAYSTACK_CURRENCY (exposed to the browser in next.config.ts). */
export const DISPLAY_CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "NGN";

export function formatMoney(amount: number | undefined | null, currency: string = DISPLAY_CURRENCY): string {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount || 0);
  } catch {
    return `${currency} ${(amount || 0).toLocaleString()}`;
  }
}
