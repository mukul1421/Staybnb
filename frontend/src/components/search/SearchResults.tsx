"use client";

import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MapIcon } from "@/components/icons";
import { CardSkeleton, ListingCard } from "@/components/listing/ListingCard";
import type { Bounds } from "@/components/map/ResultsMap";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/misc";
import { useListings } from "@/hooks/useListings";
import { errorMessage, type Query } from "@/lib/api";
import { countFilters, filterQuery, NO_FILTERS, readFilters, type Filters } from "@/lib/filters";
import { fromSlug, readStay, searchHref, stayQuery } from "@/lib/search";
import { FilterButton } from "./FilterButton";
import { FiltersModal } from "./FiltersModal";
import { Pagination } from "./Pagination";

// Leaflet needs `window`, so it only loads in the browser.
const ResultsMap = dynamic(() => import("@/components/map/ResultsMap"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

const PAGE_SIZE = 18;

function readBounds(params: URLSearchParams): Bounds | null {
  const [north, south, east, west] = ["north", "south", "east", "west"].map((key) => Number(params.get(key) ?? NaN));
  return [north, south, east, west].every(Number.isFinite) ? { north, south, east, west } : null;
}

export function SearchResults({ slug }: { slug: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const search = readStay(params, fromSlug(slug));
  const filters = readFilters(params);
  const bounds = readBounds(new URLSearchParams(params));
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [mapOpen, setMapOpen] = useState(false); // small screens only
  const [followMap, setFollowMap] = useState(bounds !== null);
  const [activeId, setActiveId] = useState<number | null>(null);

  // Once the map is moved, its area replaces the place name.
  const base: Query = { location: bounds ? "" : search.location, ...stayQuery(search), ...bounds };
  const { data, isPending, isError, error, isPlaceholderData, refetch } = useListings({
    ...base, ...filterQuery(filters), page, page_size: PAGE_SIZE,
  });

  const go = (change: { filters?: Filters; page?: number; bounds?: Bounds | null }) => {
    const area = change.bounds === undefined ? bounds : change.bounds;
    const nextPage = change.page && change.page > 1 ? change.page : null;
    router.push(searchHref(search, { ...filterQuery(change.filters ?? filters), ...area, page: nextPage }), { scroll: change.page !== undefined });
  };

  const place = bounds ? "map area" : search.location.split(",")[0];
  const total = data?.total_count ?? 0;
  const heading = isPending ? "Searching…" : `${total} ${total === 1 ? "home" : "homes"}${place ? ` in ${place}` : ""}`;

  return (
    <main className="mx-auto flex max-w-[1920px]">
      <section className={`min-w-0 flex-1 px-6 py-6 ${mapOpen ? "max-lg:hidden" : ""}`}>
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-semibold">{heading}</h1>
            <p className="text-sm text-muted">Prices include all fees, before taxes</p>
          </div>
          <FilterButton count={countFilters(filters)} onClick={() => setFiltersOpen(true)} />
        </div>

        {isError ? (
          <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />
        ) : data && total === 0 ? (
          <EmptyState title="No exact matches" action={
            <div className="flex flex-wrap gap-3">
              {countFilters(filters) > 0 && <Button look="outline" onClick={() => go({ filters: NO_FILTERS })}>Remove all filters</Button>}
              {bounds && <Button look="outline" onClick={() => { setFollowMap(false); go({ bounds: null }); }}>Reset map area</Button>}
              {!countFilters(filters) && !bounds && <Button look="outline" onClick={() => router.push("/homes")}>Browse all homes</Button>}
            </div>
          }>
            Try changing your dates, removing filters, or searching somewhere nearby.
          </EmptyState>
        ) : (
          <div className={`grid gap-x-6 gap-y-9 sm:grid-cols-2 xl:grid-cols-3 ${isPlaceholderData ? "opacity-50" : ""}`}>
            {data?.items.map((listing) => <ListingCard key={listing.id} listing={listing} search={search} onHover={setActiveId} />)}
            {isPending && Array.from({ length: 9 }, (_, n) => <CardSkeleton key={n} />)}
          </div>
        )}

        {data && total > 0 && (
          <div className="space-y-4 pt-12 pb-4 text-center">
            <Pagination page={page} pageCount={data.page_count} onPage={(next) => go({ page: next })} />
            <p className="text-sm text-muted">{(page - 1) * PAGE_SIZE + 1} – {Math.min(page * PAGE_SIZE, total)} of {total}</p>
          </div>
        )}
      </section>

      <aside aria-label="Map" className={`sticky top-20 h-[calc(100dvh-80px)] lg:w-[42%] lg:p-6 lg:pl-0 ${mapOpen ? "w-full" : "max-lg:hidden"}`}>
        <div className="relative size-full overflow-hidden lg:rounded-2xl">
          <ResultsMap listings={data?.items ?? []} activeId={activeId} search={search} followMap={followMap} onMove={(area) => go({ bounds: area })} />
          <label className="absolute top-4 left-1/2 z-10 flex -translate-x-1/2 cursor-pointer items-center gap-2 rounded-lg bg-surface px-4 py-3 text-sm font-semibold whitespace-nowrap shadow-card">
            <input type="checkbox" checked={followMap} className="size-5 accent-ink"
              onChange={(event) => { setFollowMap(event.target.checked); if (!event.target.checked && bounds) go({ bounds: null }); }} />
            Search as I move the map
          </label>
        </div>
      </aside>

      <button type="button" onClick={() => setMapOpen(!mapOpen)} className="fixed bottom-20 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-[#222] px-5 py-3.5 text-sm font-semibold text-white shadow-pop lg:hidden">
        {mapOpen ? "Show list" : "Show map"} <MapIcon width={16} height={16} />
      </button>

      {filtersOpen && (
        <FiltersModal initial={filters} base={base} hasDates={search.checkin !== null} onClose={() => setFiltersOpen(false)}
          onApply={(next) => { setFiltersOpen(false); go({ filters: next }); }} />
      )}
    </main>
  );
}
