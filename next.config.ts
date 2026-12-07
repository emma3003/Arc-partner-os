import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@prisma/client", "pptxgenjs", "docx", "pdf-lib"],
};

export default nextConfig;
