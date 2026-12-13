import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Find Local Businesses in Nigeria | KÒ WÓN",
  description: "Discover Nigerian businesses, shops, salons, makers, and service providers by name, what they do, and their area.",
  alternates: { canonical: "/businesses" },
  openGraph: {
    type: "website",
    title: "Find Local Businesses in Nigeria | KÒ WÓN",
    description: "Discover local shops, salons, makers, and service providers across Nigeria on KÒ WÓN.",
    url: "https://kowon.ng/businesses",
    siteName: "KÒ WÓN",
  },
};

export default function BusinessesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
