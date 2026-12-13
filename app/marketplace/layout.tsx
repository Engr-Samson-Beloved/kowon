import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find Services, Products & Local Talent in Nigeria | KÒ WÓN",
  description: "Browse local services, independent talent, and products from businesses across Nigeria. Search by category and area on KÒ WÓN.",
  alternates: { canonical: "/marketplace" },
  openGraph: {
    type: "website",
    title: "Find Services, Products & Local Talent in Nigeria | KÒ WÓN",
    description: "Browse local services, independent talent, and products from businesses across Nigeria on KÒ WÓN.",
    url: "https://kowon.ng/marketplace",
    siteName: "KÒ WÓN",
  },
};

export default function MarketplaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
