import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // One currency setting for server (Paystack) and browser (price display).
  env: {
    NEXT_PUBLIC_CURRENCY: (process.env.PAYSTACK_CURRENCY || "NGN").toUpperCase(),
  },
};

export default nextConfig;
