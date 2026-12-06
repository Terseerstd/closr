"use client";

import { Printer } from "lucide-react";

export default function PrintButton({ label = "Download PDF", className = "" }: { label?: string; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={`inline-flex items-center gap-1.5 cursor-pointer print:hidden ${className}`}
    >
      <Printer className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}
