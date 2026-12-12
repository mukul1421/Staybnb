import type { Metadata } from "next";
import { HostReviews } from "@/components/hosting/HostReviews";

export const metadata: Metadata = { title: "Guest reviews" };

export default function Page() {
  return <HostReviews />;
}
