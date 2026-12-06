import DashboardShell from "@/components/DashboardShell";
import { requirePageSession } from "@/lib/auth";
import { logoutAction } from "@/lib/actions";
import { verifyTransaction } from "@/lib/paystack";
import { confirmSubscriptionCheckout, SUBSCRIPTION_REF_PREFIX } from "@/lib/billing";
import BillingClient from "./BillingClient";

export const metadata = { title: "Billing" };

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string; trxref?: string }>;
}) {
  const { session, username, userInitials } = await requirePageSession();
  const { reference, trxref } = await searchParams;

  // Paystack redirects back here after subscription checkout.
  let checkoutNotice: "success" | "failed" | null = null;
  const ref = reference || trxref;
  if (ref && ref.startsWith(`${SUBSCRIPTION_REF_PREFIX}${session.userId}_`)) {
    try {
      const tx = await verifyTransaction(ref);
      const result = await confirmSubscriptionCheckout(tx);
      checkoutNotice = result.ok ? "success" : "failed";
      if (!result.ok) console.error(`[billing callback] ${ref}: ${result.reason}`);
    } catch (e) {
      console.error("[billing callback] verify error", e);
      checkoutNotice = "failed";
    }
  }

  return (
    <DashboardShell username={username} userInitials={userInitials} onLogout={logoutAction} activePath="/dashboard/billing">
      <BillingClient checkoutNotice={checkoutNotice} />
    </DashboardShell>
  );
}
