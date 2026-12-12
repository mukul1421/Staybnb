import type { Metadata } from "next";
import { WishlistView } from "@/components/wishlist/WishlistView";

export const metadata: Metadata = { title: "Shared wishlist" };

export default async function SharedWishlistPage({ params }: PageProps<"/wishlists/shared/[token]">) {
  const { token } = await params;
  return <main className="mx-auto max-w-[1280px] px-6 py-10"><WishlistView path={`shared/${token}`} /></main>;
}
