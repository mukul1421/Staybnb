import type { Metadata } from "next";
import { ListingsGrid } from "@/components/hosting/ListingsGrid";

export const metadata: Metadata = { title: "Your listings" };

export default function Page() {
  return <ListingsGrid />;
}
