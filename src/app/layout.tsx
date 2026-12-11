import type { Metadata } from "next";
import localFont from "next/font/local";
import "@/app/globals.css";
import { SmoothScroll } from "@/components/storefront/smooth-scroll";
import { direction, getLocale } from "@/lib/i18n";

// Self-hosted fonts
const geist = localFont({
  src: [
    { path: "./fonts/Geist-latin.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/Geist-latin-ext.woff2", weight: "100 900", style: "normal" }
  ],
  variable: "--font-latin",
  display: "swap"
});

const geistMono = localFont({
  src: [
    { path: "./fonts/GeistMono-latin.woff2", weight: "100 900", style: "normal" },
    { path: "./fonts/GeistMono-latin-ext.woff2", weight: "100 900", style: "normal" }
  ],
  variable: "--font-mono",
  display: "swap"
});

const cairo = localFont({
  src: [
    { path: "./fonts/Cairo-latin.woff2", weight: "200 1000", style: "normal" },
    { path: "./fonts/Cairo-arabic.woff2", weight: "200 1000", style: "normal" }
  ],
  variable: "--font-arabic"
});

const cormorant = localFont({
  src: "./fonts/CormorantGaramond-latin.woff2",
  variable: "--font-serif",
  display: "swap"
});

const amiri = localFont({
  src: "./fonts/Amiri-arabic.woff2",
  variable: "--font-amiri",
  display: "swap"
});

// Thmanyah Fonts (Local self-hosted with full weights including Black 900 for Extended display)
const thmanyahSans = localFont({
  src: [
    { path: "./fonts/thmanyah-sans-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/thmanyah-sans-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/thmanyah-sans-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/thmanyah-sans-Black.woff2", weight: "900", style: "normal" }
  ],
  variable: "--font-thmanyah-sans",
  display: "swap"
});

const thmanyahSerif = localFont({
  src: [
    { path: "./fonts/thmanyah-serif-display-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/thmanyah-serif-display-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/thmanyah-serif-display-Black.woff2", weight: "900", style: "normal" }
  ],
  variable: "--font-thmanyah-serif",
  display: "swap"
});

function resolveMetadataBase() {
  const configured = process.env.APP_URL?.trim();
  if (configured) return new URL(configured);
  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return new URL(vercelProd.startsWith("http") ? vercelProd : `https://${vercelProd}`);
  }
  return new URL("http://localhost:3000");
}

export const metadata: Metadata = {
  title: {
    default: "وهج | Wahaj — شموع صويا طبيعية",
    template: "%s | Wahaj"
  },
  description:
    "شموع صويا طبيعية ١٠٠٪ بفتيل قطني نقي، مسكوبة يدوياً في دفعات صغيرة لأمسيات هادئة ودافئة.",
  metadataBase: resolveMetadataBase(),
  icons: {
    icon: [
      { url: "/brand/wahaj-icon.png?v=5", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico?v=5", sizes: "48x48" }
    ],
    shortcut: "/brand/wahaj-icon.png?v=5",
    apple: "/brand/wahaj-icon.png?v=5"
  },
  openGraph: {
    type: "website",
    url: "/",
    title: "وهج | Wahaj — شموع صويا طبيعية",
    description:
      "شموع صويا طبيعية ١٠٠٪ بفتيل قطني نقي، مسكوبة يدوياً في دفعات صغيرة لأمسيات هادئة ودافئة.",
    siteName: "وهج | Wahaj",
    images: [
      {
        url: "/brand/og-wahaj.jpg?v=1",
        width: 1200,
        height: 630,
        alt: "وهج | Wahaj Candles"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "وهج | Wahaj — شموع صويا طبيعية",
    description:
      "شموع صويا طبيعية ١٠٠٪ بفتيل قطني نقي، مسكوبة يدوياً في دفعات صغيرة لأمسيات هادئة ودافئة.",
    images: ["/brand/og-wahaj.jpg?v=1"]
  }
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html dir={direction(locale)} lang={locale}>
      <body
        className={`${geist.variable} ${geistMono.variable} ${cairo.variable} ${cormorant.variable} ${amiri.variable} ${thmanyahSans.variable} ${thmanyahSerif.variable} font-sans bg-[#f7f4ee] text-[#1C1917] antialiased`}
      >
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
