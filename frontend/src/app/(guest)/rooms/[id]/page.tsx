import type { Metadata } from "next";
import { ListingPage } from "@/components/detail/ListingPage";

export const metadata: Metadata = { title: "Home details" };

export default async function RoomPage({ params }: PageProps<"/rooms/[id]">) {
  const { id } = await params;
  return <ListingPage key={id} id={Number(id)} />;
}
