const DEFAULT_APP_ORIGIN = "https://app.kowon.ng";

export function appHref(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const configuredOrigin = process.env.NEXT_PUBLIC_APP_ORIGIN?.replace(/\/$/, "");

  if (configuredOrigin) return `${configuredOrigin}${normalizedPath}`;
  if (process.env.NODE_ENV === "development") return normalizedPath;
  return `${DEFAULT_APP_ORIGIN}${normalizedPath}`;
}
