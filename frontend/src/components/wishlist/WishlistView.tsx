"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CARD_GRID } from "@/components/home/HomesFeed";
import { ChevronLeft } from "@/components/icons";
import { CardSkeleton, ListingCard } from "@/components/listing/ListingCard";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/misc";
import { ConfirmModal } from "@/components/ui/Modal";
import { WISHLISTS } from "@/hooks/useWishlists";
import { api, errorMessage } from "@/lib/api";
import { dateRange, plural } from "@/lib/format";
import type { WishlistDetail } from "@/lib/types";
import { useUi } from "@/stores/ui";

/** The owner's editable list, or a read-only copy opened from a share link. */
export function WishlistView({ path }: { path: string }) {
  const { data: wishlist, error, refetch } = useQuery({
    queryKey: [...WISHLISTS, path],
    queryFn: () => api.get<WishlistDetail>(`/wishlists/${path}`),
  });
  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  const isOwner = Boolean(wishlist?.share_token);

  return (
    <>
      {wishlist && <Toolbar wishlist={wishlist} />}
      {wishlist?.items.length === 0 && <EmptyState title="Nothing saved yet" action={<Link href="/" className="rounded-lg bg-ink px-6 py-3 font-semibold text-surface">Explore homes</Link>}>Tap the heart on any home to save it here.</EmptyState>}
      <div className={CARD_GRID}>
        {!wishlist && Array.from({ length: 4 }, (_, n) => <CardSkeleton key={n} />)}
        {wishlist?.items.map(({ listing, note, saved_checkin, saved_checkout, saved_guests }) => (
          <div key={listing.id}>
            <ListingCard listing={listing} />
            {(saved_checkin || saved_guests) && (
              <p className="mt-1 text-sm text-muted">Saved for {[saved_checkin && saved_checkout && dateRange(saved_checkin, saved_checkout), saved_guests && plural(saved_guests, "guest")].filter(Boolean).join(" · ")}</p>
            )}
            {isOwner && wishlist && <Note wishlistId={wishlist.id} listingId={listing.id} initial={note} />}
          </div>
        ))}
      </div>
    </>
  );
}

function Toolbar({ wishlist }: { wishlist: WishlistDetail }) {
  const router = useRouter();
  const client = useQueryClient();
  const toast = useUi((state) => state.toast);
  const [dialog, setDialog] = useState<"rename" | "delete" | null>(null);
  const [name, setName] = useState(wishlist.name);
  const url = `/wishlists/${wishlist.id}`;
  const onError = (error: unknown) => toast(errorMessage(error));

  const rename = useMutation({
    mutationFn: () => api.patch(url, { name }),
    onSuccess: () => { setDialog(null); toast("Wishlist renamed"); return client.invalidateQueries({ queryKey: WISHLISTS }); },
    onError,
  });
  const remove = useMutation({
    mutationFn: () => api.delete(url),
    onSuccess: () => { router.push("/wishlists"); toast(`${wishlist.name} deleted`); return client.invalidateQueries({ queryKey: WISHLISTS, exact: true }); },
    onError,
  });
  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/wishlists/shared/${wishlist.share_token}`);
      toast("View-only link copied");
    } catch {
      toast("Couldn't copy the link");
    }
  };

  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <h1 className="flex items-center gap-3 text-[32px] font-semibold">
        {wishlist.share_token && <Link href="/wishlists" aria-label="All wishlists"><ChevronLeft width={20} height={20} /></Link>}
        {wishlist.name}
      </h1>
      {wishlist.share_token && (
        <div className="flex gap-5 text-sm">
          <Button look="link" onClick={share}>Share</Button>
          <Button look="link" onClick={() => setDialog("rename")}>Rename</Button>
          <Button look="link" onClick={() => setDialog("delete")}>Delete</Button>
        </div>
      )}
      {dialog === "rename" && (
        <ConfirmModal title="Rename wishlist" onClose={() => setDialog(null)} confirm={<Button look="dark" type="submit" form="rename" disabled={!name.trim()} loading={rename.isPending}>Save</Button>}>
          <form id="rename" onSubmit={(event: FormEvent) => { event.preventDefault(); rename.mutate(); }}>
            <input autoFocus aria-label="Name" maxLength={50} value={name} onChange={(event) => setName(event.target.value)} className="w-full rounded-lg border border-[#8c8c8c] px-4 py-4" />
            <p className="mt-2 text-xs text-muted">{name.length}/50 characters</p>
          </form>
        </ConfirmModal>
      )}
      {dialog === "delete" && (
        <ConfirmModal title="Delete this wishlist?" onClose={() => setDialog(null)} confirm={<Button look="dark" loading={remove.isPending} onClick={() => remove.mutate()}>Delete</Button>}>
          <p>“{wishlist.name}” and its saved homes will be permanently deleted.</p>
        </ConfirmModal>
      )}
    </div>
  );
}

function Note({ wishlistId, listingId, initial }: { wishlistId: number; listingId: number; initial: string }) {
  const [text, setText] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const toast = useUi((state) => state.toast);
  const save = async () => {
    if (text === saved) return;
    try {
      await api.patch(`/wishlists/${wishlistId}/items/${listingId}`, { note: text });
      setSaved(text);
      toast("Note saved");
    } catch (error) {
      toast(errorMessage(error));
    }
  };
  return <input aria-label="Private note" placeholder="Add a note" maxLength={250} value={text} onChange={(event) => setText(event.target.value)} onBlur={save} className="mt-2 w-full rounded-lg bg-soft px-3 py-2 text-sm" />;
}
