import type { Metadata } from "next";
import { RequireLogin } from "@/components/layout/RequireLogin";
import { WishlistView } from "@/components/wishlist/WishlistView";

export const metadata: Metadata = { title: "Wishlist" };

export default async function WishlistPage({ params }: PageProps<"/wishlists/[id]">) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10">
      <RequireLogin title="Wishlist" message="Log in to see your wishlist."><WishlistView path={id} /></RequireLogin>
    </main>
  );
}
