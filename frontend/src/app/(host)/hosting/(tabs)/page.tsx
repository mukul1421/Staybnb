import type { Metadata } from "next";
import { Today } from "@/components/hosting/Today";

export const metadata: Metadata = { title: "Hosting" };

export default function Page() {
  return <Today />;
}
