import { NextResponse } from "next/server";
import { isValidWebhookSignature, PaystackSubscription, PaystackTransaction } from "@/lib/paystack";
import { confirmProposalPayment } from "@/lib/proposalPayments";
import {
  SUBSCRIPTION_REF_PREFIX,
  applySubscription,
  confirmSubscriptionCheckout,
  markSubscriptionAttention,
  refreshSubscriptionsForCustomer,
} from "@/lib/billing";

// Paystack calls this on payment events. In the Paystack dashboard set the webhook URL to
// https://<your-domain>/api/webhooks/paystack and enable the Transactions and Subscriptions
// (and Invoices) event groups.
export async function POST(req: Request) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-paystack-signature");

  if (!isValidWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  let event: { event?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  if (!event.data) return NextResponse.json({ received: true });

  try {
    switch (event.event) {
      case "charge.success": {
        const tx = event.data as unknown as PaystackTransaction;
        const isSubscription = tx.reference?.startsWith(SUBSCRIPTION_REF_PREFIX) || Boolean(tx.plan && typeof tx.plan === "object" && tx.plan.plan_code);

        if (!isSubscription) {
          const result = await confirmProposalPayment(tx);
          if (!result.ok) console.error(`[Paystack webhook] ${tx.reference}: ${result.reason}`);
        } else if (tx.reference?.startsWith(SUBSCRIPTION_REF_PREFIX)) {
          const result = await confirmSubscriptionCheckout(tx);
          if (!result.ok) console.error(`[Paystack webhook] ${tx.reference}: ${result.reason}`);
        } else {
          // Renewal charge created by Paystack itself.
          await refreshSubscriptionsForCustomer(tx.customer?.id, tx.customer?.customer_code);
        }
        break;
      }
      case "subscription.create":
        await applySubscription(event.data as unknown as PaystackSubscription);
        break;
      case "subscription.not_renew":
        await applySubscription(event.data as unknown as PaystackSubscription, "non-renewing");
        break;
      case "subscription.disable":
        await applySubscription(event.data as unknown as PaystackSubscription, "cancelled");
        break;
      case "invoice.payment_failed": {
        const sub = event.data.subscription as { subscription_code?: string } | undefined;
        await markSubscriptionAttention(sub?.subscription_code);
        break;
      }
      case "invoice.update": {
        const customer = event.data.customer as { id?: number; customer_code?: string } | undefined;
        if (event.data.paid) await refreshSubscriptionsForCustomer(customer?.id, customer?.customer_code);
        break;
      }
      default:
        // Acknowledge events we don't handle so Paystack stops retrying them.
        break;
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    // Transient failure (e.g. database down): a non-2xx makes Paystack retry later.
    console.error(`[Paystack webhook] ${event.event} processing error:`, error);
    return NextResponse.json({ error: "Processing failed" }, { status: 500 });
  }
}
