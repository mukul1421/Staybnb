"use client";

import Link from "next/link";
import { HeartIcon } from "@/components/icons";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/misc";
import { Photo } from "@/components/ui/Photo";
import { useWishlists } from "@/hooks/useWishlists";
import { errorMessage } from "@/lib/api";

function Cover({ photos }: { photos: string[] }) {
  if (photos.length === 0) {
    return <div className="grid aspect-square place-items-center rounded-3xl bg-soft text-muted"><HeartIcon width={40} height={40} /></div>;
  }
  const shown = photos.length >= 4 ? photos.slice(0, 4) : photos.slice(0, 1);
  return (
    <div className={`grid aspect-square gap-0.5 overflow-hidden rounded-3xl ${shown.length === 4 ? "grid-cols-2 grid-rows-2" : ""}`}>
      {shown.map((photo, n) => <Photo key={`${photo}-${n}`} src={photo} alt="" className="size-full min-h-0" />)}
    </div>
  );
}

export function WishlistsIndex() {
  const { data: wishlists, error, refetch } = useWishlists();
  return (
    <>
      <h1 className="mb-8 text-[32px] font-semibold">Wishlists</h1>
      {error ? <ErrorState message={errorMessage(error)} onRetry={() => refetch()} /> : wishlists?.length === 0 ? (
        <EmptyState title="Create your first wishlist" action={<Link href="/" className="rounded-lg bg-ink px-6 py-3 font-semibold text-surface">Start exploring</Link>}>
          As you search, tap the heart to save your favourite places to stay.
        </EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-6 md:grid-cols-3 lg:grid-cols-4">
          {!wishlists && [0, 1, 2].map((n) => <Skeleton key={n} className="aspect-square rounded-3xl" />)}
          {wishlists?.map((wishlist) => (
            <Link key={wishlist.id} href={`/wishlists/${wishlist.id}`}>
              <Cover photos={wishlist.covers} />
              <h2 className="mt-3 truncate font-semibold">{wishlist.name}</h2>
              <p className="text-sm text-muted">{wishlist.listing_ids.length} saved</p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
