import type { ReactNode } from "react";
export default function DiscoverLayout({ children, detail }: { children: ReactNode; detail: ReactNode }) {
  return <>{children}{detail}</>;
}
