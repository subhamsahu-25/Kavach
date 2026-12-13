import type { Metadata } from "next";
import { Archivo, Mukta, Spline_Sans_Mono } from "next/font/google";
import { siteBase } from "@/lib/site";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin", "latin-ext"],
  variable: "--font-archivo",
  display: "swap",
});

const mukta = Mukta({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["devanagari", "latin", "latin-ext"],
  variable: "--font-mukta",
  display: "swap",
});

const splineMono = Spline_Sans_Mono({
  subsets: ["latin", "latin-ext"],
  variable: "--font-spline-mono",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteBase()),
  title: "Kavach — real-time call defence",
  description:
    "Kavach listens with you, itemizes phone-scam manipulation as it happens, and prepares text evidence for a cyber fraud complaint.",
  openGraph: {
    title: "Kavach — real-time call defence",
    description:
      "Kavach listens with you, itemizes phone-scam manipulation as it happens, and prepares text evidence for a cyber fraud complaint.",
    type: "website",
    images: [{ url: "/og.png", width: 1440, height: 756, alt: "Kavach landing page with a live slip at risk 100" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Kavach — real-time call defence",
    description:
      "Kavach listens with you, itemizes phone-scam manipulation as it happens, and prepares text evidence for a cyber fraud complaint.",
    images: ["/og.png"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${archivo.variable} ${mukta.variable} ${splineMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
