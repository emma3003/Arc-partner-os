import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";

const dmSans = DM_Sans({ subsets: ["latin"], variable: "--font-dm-sans", weight: ["400", "500", "700"] });

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Arc Partner OS",
  description: "Source, research, negotiate, track and maintain Arc partnerships.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB" className={dmSans.variable}>
      <body className="min-h-screen">
        <Nav />
        <main className="mx-auto max-w-[1400px] px-5 pb-20 pt-6 md:px-8">{children}</main>
      </body>
    </html>
  );
}
