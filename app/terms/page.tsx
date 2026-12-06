import LegalPage, { LEGAL_CONTACT, LEGAL_ENTITY } from "@/components/LegalPage";

export const metadata = { title: "Terms of Service" };

// Template: have these terms reviewed by a lawyer for your jurisdiction before launch.
export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="[date]">
      <p>
        These terms govern your use of Closr (the &ldquo;Service&rdquo;), operated by {LEGAL_ENTITY} (&ldquo;we&rdquo;, &ldquo;us&rdquo;).
        By creating an account you agree to them.
      </p>

      <h2>1. Your account</h2>
      <p>
        You must give accurate information and keep your password secure. You are responsible for everything done with your
        account. You must be old enough to form a binding contract where you live.
      </p>

      <h2>2. What the Service does</h2>
      <p>
        Closr helps you draft offers and proposals with AI, qualify leads, collect e-signatures and take payment. AI-generated
        content can be wrong or incomplete: review everything before you send it. You are responsible for the proposals,
        prices and promises you make to your clients.
      </p>

      <h2>3. Your clients and your content</h2>
      <p>
        You own the content you create. You give us the permission we need to host, process and display it in order to run the
        Service. You confirm you have the right to give us your clients&apos; and leads&apos; details and that you will use them
        lawfully.
      </p>

      <h2>4. E-signatures and client payments</h2>
      <p>
        Clients can sign proposals electronically; we record the signer&apos;s name, time, IP address, browser and a fingerprint of
        the signed terms. Client payments are processed by Paystack and are subject to Paystack&apos;s terms. The agreement for the
        work is between you and your client; we are not a party to it.
      </p>

      <h2>5. Subscriptions and billing</h2>
      <ul>
        <li>Paid plans are billed in advance through Paystack and renew automatically until cancelled.</li>
        <li>You can cancel at any time in Billing; your plan stays active until the end of the period you paid for.</li>
        <li>Unless the law requires otherwise, payments are non-refundable. [Adjust to your refund policy.]</li>
        <li>We may change prices with at least [30] days&apos; notice.</li>
      </ul>

      <h2>6. Acceptable use</h2>
      <p>
        Don&apos;t use the Service to send spam, mislead people, break the law, infringe others&apos; rights, or interfere with or try to
        break into the Service.
      </p>

      <h2>7. Suspension and termination</h2>
      <p>
        We may suspend or close accounts that break these terms. You can stop using the Service and ask us to delete your
        account at any time.
      </p>

      <h2>8. Disclaimers and liability</h2>
      <p>
        The Service is provided &ldquo;as is&rdquo;. To the extent the law allows, we are not liable for indirect or consequential
        losses, and our total liability is limited to the amount you paid us in the [12] months before the claim.
      </p>

      <h2>9. Changes and governing law</h2>
      <p>
        We may update these terms and will tell you about material changes. These terms are governed by the laws of
        [jurisdiction].
      </p>

      <h2>Contact</h2>
      <p>Questions about these terms: {LEGAL_CONTACT}</p>
    </LegalPage>
  );
}
