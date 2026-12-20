import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Horus — 供应链风险情报",
  description: "Horus：面向半导体、人工智能与电池行业的全球供应链风险情报平台——由免费开放数据驱动。",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Reading the request headers renders every page per request, so Next.js can
  // stamp src/proxy.ts's CSP nonce on its inline scripts (issue #59). The nonce
  // itself is applied by Next from the CSP request header; this read is what
  // opts the tree into dynamic rendering.
  await headers();
  return (
    <html
      lang="zh-CN"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        {children}
      </body>
    </html>
  );
}
