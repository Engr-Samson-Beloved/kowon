import type { Metadata } from "next";
import Discovery from "./discovery";
export const metadata: Metadata = { title: "Discover good work", description: "Explore local talent, independent brands and products. Nigerian roots. African ambition.", alternates: { canonical: "/discover" } };
export default function Page() { return <Discovery />; }
