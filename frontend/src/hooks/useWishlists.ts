import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, errorMessage } from "@/lib/api";
import type { WishlistSummary } from "@/lib/types";
import { useUi } from "@/stores/ui";
import { useAuthGate, useUser } from "./useAuth";

export const WISHLISTS = ["wishlists"];

export function useWishlists() {
  const { user } = useUser();
  return useQuery({
    queryKey: WISHLISTS,
    queryFn: () => api.get<WishlistSummary[]>("/wishlists"),
    enabled: user !== null,
  });
}

interface SavedStay {
  checkin?: string | null;
  checkout?: string | null;
  guests?: number | null;
}

/** Adds or removes one listing, updating every heart before the server answers. */
export function useWishlistToggle() {
  const client = useQueryClient();
  const toast = useUi((state) => state.toast);

  return useMutation({
    mutationFn: ({ wishlist, listingId, save, stay }: {
      wishlist: WishlistSummary;
      listingId: number;
      save: boolean;
      stay?: SavedStay;
    }) =>
      save
        ? api.post(`/wishlists/${wishlist.id}/items`, { listing_id: listingId, ...stay })
        : api.delete(`/wishlists/${wishlist.id}/items/${listingId}`),
    onMutate: async ({ wishlist, listingId, save }) => {
      await client.cancelQueries({ queryKey: WISHLISTS });
      const previous = client.getQueryData<WishlistSummary[]>(WISHLISTS);
      client.setQueryData<WishlistSummary[]>(WISHLISTS, (lists = []) =>
        lists.map((list) => {
          if (list.id !== wishlist.id) return list;
          const others = list.listing_ids.filter((id) => id !== listingId);
          return { ...list, listing_ids: save ? [listingId, ...others] : others };
        }),
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      client.setQueryData(WISHLISTS, context?.previous);
      toast(errorMessage(error));
    },
    onSettled: () => client.invalidateQueries({ queryKey: WISHLISTS }),
  });
}

/** State and click handler for one heart button. */
export function useHeart(listingId: number) {
  const { data: wishlists = [] } = useWishlists();
  const toggle = useWishlistToggle();
  const gate = useAuthGate();
  const { toast, setSavingListing } = useUi.getState();
  const savedIn = wishlists.find((list) => list.listing_ids.includes(listingId));

  const onClick = () => {
    if (!savedIn) {
      gate(() => setSavingListing(listingId));
      return;
    }
    toggle.mutate({ wishlist: savedIn, listingId, save: false });
    toast(`Removed from ${savedIn.name}`, {
      label: "Undo",
      run: () => toggle.mutate({ wishlist: savedIn, listingId, save: true }),
    });
  };
  return { saved: savedIn !== undefined, onClick };
}
