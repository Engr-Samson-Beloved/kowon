import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find Local Businesses in Nigeria | KÓ WON",
  description: "Discover Nigerian businesses, shops, salons, makers, and service providers by name, what they do, and their area.",
  alternates: { canonical: "/businesses" },
  openGraph: {
    type: "website",
    title: "Find Local Businesses in Nigeria | KÓ WON",
    description: "Discover local shops, salons, makers, and service providers across Nigeria on KÓ WON.",
    url: "https://kowon.ng/businesses",
    siteName: "KÓ WON",
  },
};

export default function BusinessesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
