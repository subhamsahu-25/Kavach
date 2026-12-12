import type { Metadata } from "next";
import { Archivo, Mukta, Spline_Sans_Mono } from "next/font/google";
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
  title: "Kavach — real-time call defence",
  description:
    "Kavach listens with you, itemizes phone-scam manipulation as it happens, and prepares text evidence for a cyber fraud complaint.",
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
