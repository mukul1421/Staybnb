import type { Metadata } from "next";
import { RequireLogin } from "@/components/layout/RequireLogin";
import { WishlistsIndex } from "@/components/wishlist/WishlistsIndex";

export const metadata: Metadata = { title: "Wishlists" };

export default function WishlistsPage() {
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10">
      <RequireLogin title="Wishlists" message="You can create, view or edit wishlists once you've logged in."><WishlistsIndex /></RequireLogin>
    </main>
  );
}
