import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Guests } from "@/lib/search";
import type { Availability, ListingDetailData, Quote, Review } from "@/lib/types";

export const useListing = (id: number) =>
  useQuery({ queryKey: ["listing", id], queryFn: () => api.get<ListingDetailData>(`/listings/${id}`) });

export const useAvailability = (id: number) =>
  useQuery({
    queryKey: ["availability", id],
    queryFn: () => api.get<Availability>(`/listings/${id}/availability`),
    staleTime: 0, // someone else may have booked
  });

export function useQuote(id: number, checkin: string | null, checkout: string | null, guests: Guests) {
  const { adults, children, pets } = guests;
  return useQuery({
    queryKey: ["quote", id, checkin, checkout, adults, children, pets],
    queryFn: () => api.get<Quote>(`/listings/${id}/price-quote`, { checkin, checkout, adults, children, pets }),
    enabled: checkin !== null && checkout !== null,
    placeholderData: keepPreviousData,
    staleTime: 0,
  });
}

export type ReviewSort = "recent" | "highest" | "lowest";

export const useReviews = (id: number, options: { sort?: ReviewSort; q?: string; page_size: number }) =>
  useQuery({
    queryKey: ["reviews", id, options],
    queryFn: () => api.get<{ items: Review[]; total: number }>(`/listings/${id}/reviews`, options),
    placeholderData: keepPreviousData,
  });
