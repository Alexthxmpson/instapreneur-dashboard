import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The workspace root has its own lockfile; keep this app self-contained.
  turbopack: { root: path.join(__dirname) },
  // content/ is read with fs at request time (prompts, onboarding, lessons): ship it with every function.
  outputFileTracingIncludes: { "/**": ["./content/**/*"] },
};

export default nextConfig;
