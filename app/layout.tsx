import type { Metadata, Viewport } from "next";
import {
  Alex_Brush,
  Cinzel,
  Cormorant_Garamond,
  Fraunces,
  Karla,
} from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  display: "swap",
});

const karla = Karla({
  subsets: ["latin"],
  variable: "--font-karla",
  display: "swap",
});

const alexBrush = Alex_Brush({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-wedding",
  display: "swap",
});

const cinzel = Cinzel({
  subsets: ["latin"],
  variable: "--font-cinzel",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  weight: ["600", "700"],
  style: ["italic"],
  subsets: ["latin"],
  variable: "--font-calligraphic",
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3002";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "KNGREAT 2026 — Awards Ceremony",
    template: "%s | KNGREAT 2026",
  },
  description:
    "Undangan Resmi KNGREAT 2026 — GRAMMY | Kalbe Nutritionals Awards Ceremony, 14 Desember 2026 di Mercure Hotel Karawang.",
  icons: {
    icon: [
      { url: "/media/favicon/favicon.ico", sizes: "any" },
      { url: "/media/favicon/android-chrome-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/media/favicon/android-chrome-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/media/favicon/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "KNGREAT 2026 — Kalbe Nutritionals",
    title: "KNGREAT 2026 — Awards Ceremony",
    description:
      "Undangan Resmi KNGREAT 2026 — GRAMMY | 14 Desember 2026, Mercure Hotel Karawang.",
    images: [
      {
        url: "/media/og-image.png?v=20261209",
        width: 1200,
        height: 630,
        alt: "KNGREAT 2026 — Awards Ceremony",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "KNGREAT 2026 — Awards Ceremony",
    description:
      "Undangan Resmi KNGREAT 2026 — GRAMMY | 14 Desember 2026, Mercure Hotel Karawang.",
    images: ["/media/og-image.png?v=20261209"],
  },
  robots: {
    index: false,
    follow: false,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0d0f12" },
    { media: "(prefers-color-scheme: light)", color: "#c69a2f" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      className={`${karla.variable} ${fraunces.variable} ${alexBrush.variable} ${cinzel.variable} ${cormorant.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-cream text-ink">
        {children}
      </body>
    </html>
  );
}
