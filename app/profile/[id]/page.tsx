"use client";

import React from "react";
import PublicProfileView from "@/components/public-profile-view";

export default function PublicProfilePage(props: { params: Promise<{ id: string }> }) {
  const { id } = React.use(props.params);
  return <PublicProfileView identifier={id} mode="id" />;
}
