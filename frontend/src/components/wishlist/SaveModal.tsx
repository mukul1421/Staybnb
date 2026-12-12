"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { HeartIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Skeleton } from "@/components/ui/misc";
import { Photo } from "@/components/ui/Photo";
import { useWishlists, useWishlistToggle, WISHLISTS } from "@/hooks/useWishlists";
import { api, errorMessage } from "@/lib/api";
import { plural } from "@/lib/format";
import { readStay } from "@/lib/search";
import type { WishlistSummary } from "@/lib/types";
import { useUi } from "@/stores/ui";

const MAX_NAME = 50;

export function SaveModal({ listingId }: { listingId: number }) {
  const { data: wishlists, isPending } = useWishlists();
  const { setSavingListing, toast } = useUi();
  const toggle = useWishlistToggle();
  const client = useQueryClient();
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState("");
  const close = () => setSavingListing(null);

  const save = (wishlist: WishlistSummary) => {
    // Remember the dates and guests being searched, if any.
    const { checkin, checkout, adults, children } = readStay(new URLSearchParams(window.location.search));
    const stay = { checkin, checkout, guests: adults + children || null };
    toggle.mutate({ wishlist, listingId, save: true, stay });
    toast(`Saved to ${wishlist.name}`, { label: "Change", run: () => setSavingListing(listingId) });
    close();
  };

  const create = useMutation({
    mutationFn: () => api.post<WishlistSummary>("/wishlists", { name }),
    onSuccess: (wishlist) => {
      client.setQueryData<WishlistSummary[]>(WISHLISTS, (lists = []) => [wishlist, ...lists]);
      save(wishlist);
    },
    onError: (error) => toast(errorMessage(error)),
  });

  if (isCreating || wishlists?.length === 0) {
    return (
      <Modal title="Create wishlist" onClose={close}>
        <form onSubmit={(event: FormEvent) => { event.preventDefault(); create.mutate(); }}>
          <input autoFocus required maxLength={MAX_NAME} aria-label="Name" placeholder="Name" value={name} onChange={(event) => setName(event.target.value)}
            className="w-full rounded-lg border border-[#8c8c8c] px-4 py-4" />
          <p className="mt-2 mb-6 text-xs font-semibold text-muted">{name.length}/{MAX_NAME} characters</p>
          <Button type="submit" look="dark" className="w-full" disabled={!name.trim()} loading={create.isPending}>Create</Button>
        </form>
      </Modal>
    );
  }

  return (
    <Modal title="Save to wishlist" onClose={close} footer={<Button look="dark" className="w-full" onClick={() => setIsCreating(true)}>Create new wishlist</Button>}>
      <div className="grid grid-cols-2 gap-5">
        {isPending && [0, 1].map((n) => <Skeleton key={n} className="aspect-square rounded-2xl" />)}
        {wishlists?.map((wishlist) => (
          <button key={wishlist.id} type="button" onClick={() => save(wishlist)} className="text-left">
            {wishlist.covers[0] ? (
              <Photo src={wishlist.covers[0]} alt="" className="aspect-square w-full rounded-2xl" />
            ) : (
              <span className="grid aspect-square w-full place-items-center rounded-2xl bg-soft text-muted"><HeartIcon /></span>
            )}
            <span className="mt-2 block truncate font-semibold">{wishlist.name}</span>
            <span className="text-sm text-muted">{plural(wishlist.listing_ids.length, "saved", "saved")}</span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
