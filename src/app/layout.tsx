import type { Metadata } from "next";
import { Montserrat, Teko } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/seo";

const montserrat = Montserrat({
  variable: "--font-montserrat",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const teko = Teko({
  variable: "--font-teko",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Pansa Group of Companies | Werken & personeel", template: "%s" },
  description: "Vacatures, solliciteren en personeel aanvragen bij Pansa Group of Companies in Suriname.",
  applicationName: "Pansa ATS",
  openGraph: { type: "website", siteName: "Pansa Group of Companies", locale: "nl_NL" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="nl"
      className={`${montserrat.variable} ${teko.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
