import { notFound } from "next/navigation";
import PublicProfileView from "@/components/public-profile-view";
import { getPublicStorefront } from "@/lib/public-storefront";

export default async function StorefrontSlugPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const storefront = await getPublicStorefront(decodeURIComponent(slug));
  if (!storefront) notFound();

  const { profile, gigs, products } = storefront;
  const displayName = profile.company_name || profile.full_name || "Local business";
  const category = profile.skill_category || products[0]?.category || gigs[0]?.category;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    dateModified: profile.updated_at,
    mainEntity: {
      "@type": profile.role === "business" || profile.role === "client" ? "Organization" : "Person",
      name: displayName,
      url: `https://${slug}.kowon.ng`,
      ...(profile.bio ? { description: profile.bio } : {}),
      ...(profile.avatar_url ? { image: profile.avatar_url } : {}),
      ...(profile.location ? { areaServed: profile.location } : {}),
      ...(category ? { knowsAbout: [category, ...(profile.skills || [])] } : {}),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }}
      />
      <PublicProfileView
        identifier={slug}
        mode="slug"
        initialProfile={profile}
        initialGigs={gigs}
        initialProducts={products}
        standalone
      />
    </>
  );
}
