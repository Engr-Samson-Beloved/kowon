"use client";

import React from "react";
import PublicProfileView from "@/components/public-profile-view";

export default function StorefrontSlugPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = React.use(props.params);
  return <PublicProfileView identifier={decodeURIComponent(slug)} mode="slug" />;
}
