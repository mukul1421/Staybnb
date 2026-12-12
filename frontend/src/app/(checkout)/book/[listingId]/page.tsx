import type { Metadata } from "next";
import { Checkout } from "@/components/booking/Checkout";

export const metadata: Metadata = { title: "Confirm and pay" };

export default async function BookPage({ params }: PageProps<"/book/[listingId]">) {
  const { listingId } = await params;
  return <Checkout listingId={Number(listingId)} />;
}
