import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Shared frame for the small auth pages (forgot / reset password). */
export default function AuthShell({ children, backHref = "/login", backLabel = "Back to sign in" }: {
  children: React.ReactNode;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <div className="relative min-h-screen flex flex-col justify-center items-center bg-brand-dark px-6 py-12 overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-[400px] h-[400px] rounded-full bg-radial from-brand-pink/15 via-brand-purple/5 to-transparent blur-[80px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full bg-radial from-brand-purple/10 to-transparent blur-[80px] pointer-events-none" />

      <Link
        href={backHref}
        className="absolute top-6 left-6 inline-flex items-center gap-2 text-xs font-semibold text-brand-lilac hover:text-white transition-colors py-2 px-4 rounded-full border border-white/5 bg-white/2 hover:bg-white/5"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{backLabel}</span>
      </Link>

      <div className="w-full max-w-md z-10">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-1.5 text-3xl font-bold tracking-tight text-white mb-2">
            <span>Closr</span>
            <span className="text-brand-pink font-extrabold text-4xl leading-none">.</span>
          </Link>
          <p className="text-xs text-brand-lilac/70">AI Revenue Intelligence Platform</p>
        </div>
        <div className="rounded-2xl border border-brand-purple/20 bg-brand-lowest/60 backdrop-blur-md p-8 sm:p-10 shadow-2xl">
          {children}
        </div>
      </div>
    </div>
  );
}

export const authInput =
  "w-full px-4 py-3 bg-brand-low border border-brand-purple/10 text-white placeholder-brand-lilac/40 focus:border-brand-pink focus:ring-1 focus:ring-brand-pink rounded-xl text-sm transition-all outline-none";
export const authButton =
  "w-full py-3.5 px-6 rounded-full bg-brand-pink text-xs font-bold text-white transition-all hover:bg-opacity-95 shadow-[0_0_20px_rgba(255,6,109,0.3)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50";
