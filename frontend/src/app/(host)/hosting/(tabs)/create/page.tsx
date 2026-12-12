import type { Metadata } from "next";
import { StartListing } from "@/components/hosting/StartListing";

export const metadata: Metadata = { title: "Create a listing" };

export default function Page() {
  return <StartListing />;
}
