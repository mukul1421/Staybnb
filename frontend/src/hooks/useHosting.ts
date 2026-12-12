import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { HostListing, HostToday, ListingPatch } from "@/lib/types";
import { useUi } from "@/stores/ui";

export const HOST = ["host"];
const LISTINGS = [...HOST, "listings"];

export const useHostListings = () =>
  useQuery({ queryKey: LISTINGS, queryFn: () => api.get<HostListing[]>("/host/listings") });

export const useHostListing = (id: number) =>
  useQuery({ queryKey: [...LISTINGS, id], queryFn: () => api.get<HostListing>(`/host/listings/${id}`) });

export const useHostToday = () =>
  useQuery({ queryKey: [...HOST, "today"], queryFn: () => api.get<HostToday>("/host/today"), staleTime: 0 });

/** Runs a change, then refreshes everything. Failures show as a toast. */
export function useHostAction<T>(action: () => Promise<T>, onDone?: (result: T) => void) {
  const client = useQueryClient();
  const toast = useUi((state) => state.toast);
  return useMutation({
    mutationFn: action,
    onSuccess: async (result) => {
      onDone?.(result);
      await client.invalidateQueries();
    },
    onError: (error) => toast(errorMessage(error)),
  });
}

export type ListingValues = Omit<HostListing, "amenities"> & {
  amenity_ids: number[];
  new_listing_promo: boolean;
};

/** Props shared by every group of listing fields. */
export interface FieldsProps {
  values: ListingValues;
  change: (patch: ListingPatch) => void;
}

/** Local edits on top of the saved listing. Only what changed is sent. */
export function useListingForm(listing: HostListing) {
  const client = useQueryClient();
  const toast = useUi((state) => state.toast);
  const [changes, setChanges] = useState<ListingPatch>({});
  const values: ListingValues = {
    ...listing,
    amenity_ids: listing.amenities.map((amenity) => amenity.id),
    new_listing_promo: listing.new_listing_promo_remaining > 0,
    ...changes,
  };
  const save = useMutation({
    mutationFn: () => api.patch<HostListing>(`/host/listings/${listing.id}`, changes),
    onSuccess: async (saved) => {
      client.setQueryData([...LISTINGS, listing.id], saved);
      setChanges({});
      await client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== "me" });
    },
    onError: (error) => toast(errorMessage(error)),
  });
  return {
    values,
    change: (patch: ListingPatch) => setChanges((current) => ({ ...current, ...patch })),
    isDirty: Object.keys(changes).length > 0,
    save,
  };
}
