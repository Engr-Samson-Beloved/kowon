import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find Services, Products & Local Talent in Nigeria | KÓ WON",
  description: "Browse local services, independent talent, and products from businesses across Nigeria. Search by category and area on KÓ WON.",
  alternates: { canonical: "/marketplace" },
  openGraph: {
    type: "website",
    title: "Find Services, Products & Local Talent in Nigeria | KÓ WON",
    description: "Browse local services, independent talent, and products from businesses across Nigeria on KÓ WON.",
    url: "https://kowon.ng/marketplace",
    siteName: "KÓ WON",
  },
};

export default function MarketplaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
