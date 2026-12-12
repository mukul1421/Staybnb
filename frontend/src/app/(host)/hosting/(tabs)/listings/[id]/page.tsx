import type { Metadata } from "next";
import { ListingEditor } from "@/components/hosting/ListingEditor";

export const metadata: Metadata = { title: "Edit listing" };

export default async function EditListingPage({ params }: PageProps<"/hosting/listings/[id]">) {
  const { id } = await params;
  return <ListingEditor id={Number(id)} />;
}
