import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://kowon.ng";
  return ["", "/marketplace", "/businesses"].map(path => ({ url: `${baseUrl}${path}` }));
}
