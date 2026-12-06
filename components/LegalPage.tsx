import Link from "next/link";

export const LEGAL_ENTITY = process.env.NEXT_PUBLIC_LEGAL_ENTITY || "[Company legal name]";
export const LEGAL_CONTACT = process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "[contact email]";

export default function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-brand-dark px-6 py-16">
      <article className="max-w-3xl mx-auto text-brand-lilac text-sm leading-relaxed space-y-6 [&_h2]:text-white [&_h2]:text-lg [&_h2]:font-bold [&_h2]:pt-4 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_a]:text-brand-pink">
        <Link href="/" className="inline-flex items-center gap-1 text-2xl font-bold text-white">
          Closr<span className="text-brand-pink">.</span>
        </Link>
        <header>
          <h1 className="text-3xl font-black text-white">{title}</h1>
          <p className="text-xs text-brand-lilac/60 mt-1">Last updated {updated}</p>
        </header>
        {children}
      </article>
    </div>
  );
}
