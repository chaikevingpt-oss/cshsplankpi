import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "計畫經費執行平台",
  description: "學校計畫經費執行平台正式版施工骨架"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
