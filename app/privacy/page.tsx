import LegalPage, { LEGAL_CONTACT, LEGAL_ENTITY } from "@/components/LegalPage";

export const metadata = { title: "Privacy Policy" };

// Template: review with a lawyer (e.g. for NDPA / GDPR obligations) before launch.
export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="[date]">
      <p>This policy explains what personal data {LEGAL_ENTITY} collects through Closr and how we use it.</p>

      <h2>What we collect</h2>
      <ul>
        <li><strong>Account data:</strong> your name, email, business name, password (stored hashed) and settings.</li>
        <li><strong>Content you create:</strong> offers, proposals, objection notes and lead records.</li>
        <li>
          <strong>Your clients&apos; and leads&apos; data:</strong> names, emails, companies and the details they submit through your
          application form or proposal links.
        </li>
        <li>
          <strong>Signature records:</strong> signer name, drawn signature, time, IP address and browser, kept as evidence of
          the signature.
        </li>
        <li>
          <strong>Payment data:</strong> payment references and status. Card details are handled by Paystack and never reach
          our servers.
        </li>
        <li><strong>Technical data:</strong> a login cookie and IP addresses used for security and rate limiting.</li>
      </ul>

      <h2>Who processes it for us</h2>
      <ul>
        <li>Paystack: subscription and client payments.</li>
        <li>Google (Gemini API): generating offers, proposals, lead scores and objection responses from the text you provide.</li>
        <li>Our email provider: verification, notification and proposal emails.</li>
        <li>Our database and hosting providers: [list providers and regions].</li>
      </ul>
      <p>We do not sell personal data.</p>

      <h2>Why we use it</h2>
      <p>
        To provide the Service, keep it secure, process payments, send the emails you trigger, and comply with the law. For
        your clients&apos; and leads&apos; data, you decide why it&apos;s collected and we process it on your behalf.
      </p>

      <h2>How long we keep it</h2>
      <p>
        We keep account data while your account is open and delete it within [30] days of a deletion request, except records
        we must keep by law (such as payment records) or signature records needed as evidence of an agreement.
      </p>

      <h2>Your rights</h2>
      <p>
        You can access, correct, export or delete your data, and object to some processing. Email {LEGAL_CONTACT}. You can also
        complain to your data protection authority.
      </p>

      <h2>Cookies</h2>
      <p>We use one essential cookie to keep you signed in. We don&apos;t use advertising cookies.</p>

      <h2>Contact</h2>
      <p>{LEGAL_CONTACT}</p>
    </LegalPage>
  );
}
