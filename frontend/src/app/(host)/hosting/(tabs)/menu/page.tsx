import type { Metadata } from "next";
import { HostMenu } from "@/components/hosting/HostMenu";

export const metadata: Metadata = { title: "Menu" };

export default function Page() {
  return <HostMenu />;
}
