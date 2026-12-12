"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { CardSkeleton, ListingCard } from "@/components/listing/ListingCard";
import { CategoryRow } from "@/components/search/CategoryRow";
import { FilterButton } from "@/components/search/FilterButton";
import { FiltersModal } from "@/components/search/FiltersModal";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState } from "@/components/ui/misc";
import { useListingFeed } from "@/hooks/useListings";
import { errorMessage, toQueryString } from "@/lib/api";
import { countFilters, filterQuery, NO_FILTERS, readFilters, type Filters } from "@/lib/filters";

export const CARD_GRID = "grid gap-x-6 gap-y-10 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5";

/** Browse everything by category, with filters kept in the URL. */
export function HomesFeed() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const category = params.get("category");
  const filters = readFilters(params);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const feed = useListingFeed({ ...filterQuery(filters), category, page_size: 20 });

  const show = (nextCategory: string | null, nextFilters: Filters) =>
    router.replace(path + toQueryString({ category: nextCategory, ...filterQuery(nextFilters) }), { scroll: false });

  const listings = feed.data?.pages.flatMap((page) => page.items) ?? [];

  return (
    <main className="mx-auto max-w-[1760px] px-6 pb-8 lg:px-20">
      <h1 className="sr-only">Browse homes</h1>
      <div className="sticky top-[140px] z-20 flex items-center gap-4 bg-surface pt-3 md:top-20">
        <CategoryRow selected={category} onSelect={(slug) => show(slug, filters)} />
        <FilterButton count={countFilters(filters)} onClick={() => setFiltersOpen(true)} />
      </div>
      <p className="py-4 text-sm text-muted">Prices include all fees, before taxes</p>
      {feed.isError ? (
        <ErrorState message={errorMessage(feed.error)} onRetry={() => feed.refetch()} />
      ) : !feed.isPending && listings.length === 0 ? (
        <EmptyState title="No exact matches" action={<Button look="outline" onClick={() => show(null, NO_FILTERS)}>Remove all filters</Button>}>
          Try another category, or remove some of your filters.
        </EmptyState>
      ) : (
        <div className={CARD_GRID}>
          {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
          {(feed.isPending || feed.isFetchingNextPage) && Array.from({ length: 10 }, (_, n) => <CardSkeleton key={n} />)}
        </div>
      )}
      {feed.hasNextPage && (
        <div className="pt-12 text-center">
          <p className="mb-4 text-lg font-semibold">Continue exploring homes</p>
          <Button look="dark" loading={feed.isFetchingNextPage} onClick={() => feed.fetchNextPage()}>Show more</Button>
        </div>
      )}
      {filtersOpen && (
        <FiltersModal initial={filters} base={{ category }} hasDates={false} onClose={() => setFiltersOpen(false)}
          onApply={(next) => { setFiltersOpen(false); show(category, next); }} />
      )}
    </main>
  );
}
