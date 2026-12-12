import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api, type Query } from "@/lib/api";
import type { Amenity, Category, SearchResult } from "@/lib/types";

/** One numbered page. The old page stays on screen while the next one loads. */
export function useListings(query: Query) {
  return useQuery({
    queryKey: ["listings", query],
    queryFn: () => api.get<SearchResult>("/listings", query),
    placeholderData: keepPreviousData,
  });
}

/** Pages that pile up behind a "Show more" button. */
export function useListingFeed(query: Query) {
  return useInfiniteQuery({
    queryKey: ["listings", "feed", query],
    queryFn: ({ pageParam }) => api.get<SearchResult>("/listings", { ...query, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.page_count ? last.page + 1 : undefined),
  });
}

export const useCategories = () =>
  useQuery({
    queryKey: ["categories"],
    queryFn: () => api.get<Category[]>("/categories"),
    staleTime: Infinity,
  });

export const useAmenities = () =>
  useQuery({
    queryKey: ["amenities"],
    queryFn: () => api.get<Amenity[]>("/amenities"),
    staleTime: Infinity,
  });
