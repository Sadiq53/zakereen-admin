import type { NextConfig } from "next";

const resolvedApiUrl =
  process.env.NEXT_PUBLIC_API_URL || process.env.NEXT_API_URL || "";

const nextConfig: NextConfig = {
  ...(resolvedApiUrl
    ? {
        env: {
          NEXT_PUBLIC_API_URL: resolvedApiUrl,
        },
      }
    : {}),
};

export default nextConfig;
