export const STOREFRONT_ROOT = "kowon.ng";

const reserved = new Set(["app", "www", "api", "admin", "mail", "support", "help", "blog", "shop", "store", "static", "assets"]);

export function isStorefrontHandleAvailableFormat(handle: string): boolean {
  return /^[a-z0-9](?:[a-z0-9-]{0,46}[a-z0-9])?$/.test(handle) && !reserved.has(handle);
}

export function storefrontUrl(handle: string): string {
  return `https://${handle}.${STOREFRONT_ROOT}`;
}

export function storefrontHandleFromHost(host: string): string | null {
  const hostname = host.split(":")[0].toLowerCase();
  const suffix = `.${STOREFRONT_ROOT}`;
  if (!hostname.endsWith(suffix)) return null;
  const handle = hostname.slice(0, -suffix.length);
  return isStorefrontHandleAvailableFormat(handle) ? handle : null;
}

export function storefrontSuggestions(base: string): string[] {
  const stem = base.replace(/-+$/g, "").slice(0, 38) || "my-business";
  return [`${stem}-ng`, `${stem}-studio`, `${stem}-shop`].filter(isStorefrontHandleAvailableFormat);
}
