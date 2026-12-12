"use client";

import Link from "next/link";
import { useState } from "react";
import { HomeIcon, PlusIcon, TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/misc";
import { ConfirmModal } from "@/components/ui/Modal";
import { Photo } from "@/components/ui/Photo";
import { useHostAction, useHostListings } from "@/hooks/useHosting";
import { useMoney } from "@/hooks/useMoney";
import { api, errorMessage } from "@/lib/api";
import type { HostListing } from "@/lib/types";
import { useUi } from "@/stores/ui";

const STATUS: Record<HostListing["status"], { label: string; dot: string }> = {
  listed: { label: "Listed", dot: "bg-success" },
  draft: { label: "In progress", dot: "bg-warning" },
  unlisted: { label: "Unlisted", dot: "bg-[#6a6a6a]" },
};

export const listingName = (listing: HostListing): string =>
  listing.title || `Your ${listing.property_type.toLowerCase()} listing`;

export function ListingStatus({ status }: { status: HostListing["status"] }) {
  const { label, dot } = STATUS[status];
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#222] shadow-pill">
      <span className={`size-2 rounded-full ${dot}`} />{label}
    </span>
  );
}

export function ListingsGrid() {
  const { data: listings, error, refetch } = useHostListings();
  return (
    <>
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold whitespace-nowrap sm:text-[32px]">Your listings</h1>
        <Link href="/hosting/create" className="flex items-center gap-2 rounded-full bg-[#f2f2f2] whitespace-nowrap px-5 py-3 text-sm font-semibold hover:bg-hair">
          <PlusIcon width={16} height={16} /> Create listing
        </Link>
      </div>
      {error && <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />}
      {listings?.length === 0 && (
        <EmptyState title="You don't have any listings yet">Create a listing to start getting bookings.</EmptyState>
      )}
      <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {!listings && !error && [0, 1, 2].map((n) => <Skeleton key={n} className="aspect-square rounded-2xl" />)}
        {listings?.map((listing) => <HostListingCard key={listing.id} listing={listing} />)}
      </div>
    </>
  );
}

function HostListingCard({ listing }: { listing: HostListing }) {
  const money = useMoney();
  const [deleting, setDeleting] = useState(false);
  const name = listingName(listing);
  const href = listing.status === "draft" ? `/hosting/create/${listing.id}` : `/hosting/listings/${listing.id}`;
  const details = [listing.city, listing.base_price > 0 && `${money(listing.base_price)} a night`].filter(Boolean);
  return (
    <article>
      <Link href={href} className="relative block">
        {listing.photos[0] ? (
          <Photo src={listing.photos[0]} alt="" className="aspect-[20/19] w-full rounded-2xl" />
        ) : (
          <div className="grid aspect-[20/19] place-items-center rounded-2xl bg-soft text-muted">
            <HomeIcon width={48} height={48} />
          </div>
        )}
        <span className="absolute top-4 left-4"><ListingStatus status={listing.status} /></span>
        <h2 className="mt-3 truncate font-semibold">{name}</h2>
      </Link>
      <div className="flex items-center justify-between gap-3 text-sm">
        <p className="truncate text-muted">{details.join(" · ") || "Continue where you left off"}</p>
        <button type="button" aria-label={`Delete ${name}`} onClick={() => setDeleting(true)} className="rounded-full p-2 hover:bg-soft">
          <TrashIcon width={18} height={18} />
        </button>
      </div>
      {deleting && <DeleteListing listing={listing} onClose={() => setDeleting(false)} />}
    </article>
  );
}

interface DeleteListingProps {
  listing: HostListing;
  onClose: () => void;
  onDeleted?: () => void;
}

export function DeleteListing({ listing, onClose, onDeleted }: DeleteListingProps) {
  const toast = useUi((state) => state.toast);
  const remove = useHostAction(
    () => api.delete(`/host/listings/${listing.id}`),
    () => {
      onClose();
      toast("Listing deleted");
      onDeleted?.();
    },
  );
  return (
    <ConfirmModal
      title="Delete this listing?"
      onClose={onClose}
      confirm={<Button look="dark" loading={remove.isPending} onClick={() => remove.mutate()}>Delete</Button>}
    >
      <p>
        “{listingName(listing)}” will be removed for good. Past reservations keep their receipts. If you only want a
        break, unlist it instead.
      </p>
    </ConfirmModal>
  );
}
