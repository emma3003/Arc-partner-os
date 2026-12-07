import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "pptxgenjs", "docx", "pdf-lib"],
  // Brand images are read from disk when building slides and PDFs.
  outputFileTracingIncludes: { "/api/**": ["./public/brand/**"] },
};

export default nextConfig;
