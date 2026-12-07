import type { Metadata } from "next";
import { DM_Mono, DM_Sans } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { PrototypeBanner } from "@/components/PrototypeBanner";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", weight: ["300", "400", "500", "700"] });
const dmMono = DM_Mono({ subsets: ["latin"], variable: "--font-dm-mono", weight: ["400", "500"] });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Arc Partner OS",
  description: "Source, research, negotiate, track and maintain Arc partnerships.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={`${dmSans.variable} ${dmMono.variable}`}>
      <body className="min-h-screen">
        <PrototypeBanner />
        <Nav />
        <main className="mx-auto max-w-[1400px] px-5 pb-24 pt-8 md:px-8">{children}</main>
      </body>
    </html>
  );
}
