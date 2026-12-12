import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Messages" };

export default function Page() {
  return <EmptyState title="Messages are coming soon">Guests can already send you a note with a booking request. You will find it under Today.</EmptyState>;
}
