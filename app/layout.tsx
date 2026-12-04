import type { Metadata } from "next";
import { Open_Sans, Public_Sans } from "next/font/google";
import "./globals.css";

const openSans = Open_Sans({
  variable: "--font-open-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: {
    default: "KÓ WON — Local Commerce & Services Marketplace",
    template: "%s | KÓ WON",
  },
  description: "Discover trusted local businesses, independent talent, freelancers, products, and services across Nigeria and Africa.",
  keywords: [
    "Kowon",
    "local businesses Nigeria",
    "independent talent Nigeria",
    "tailoring Nigeria",
    "affordable web designers Lagos",
    "local services marketplace",
    "African storefront",
    "skilled artisans Nigeria",
    "student talents",
  ],
  authors: [{ name: "KÓ WON" }],
  creator: "KÓ WON",
  metadataBase: new URL("https://kowon.ng"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_NG",
    url: "https://kowon.ng",
    title: "KÓ WON — Local Commerce & Services Marketplace",
    description: "Discover local businesses, independent talent, freelancers, products, and services on KÓ WON.",
    siteName: "KÓ WON",
  },
  twitter: {
    card: "summary_large_image",
    title: "KÓ WON — Local Commerce & Services Marketplace",
    description: "Discover local businesses, independent talent, freelancers, products, and services on KÓ WON.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${openSans.variable} ${publicSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        {children}
      </body>
    </html>
  );
}
