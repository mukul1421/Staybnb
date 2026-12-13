"use client";

import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { useState } from "react";
import { ChevronDown, SearchIcon } from "@/components/icons";
import { Skeleton } from "@/components/ui/misc";
import { useListings } from "@/hooks/useListings";
import { useMoney } from "@/hooks/useMoney";
import { api } from "@/lib/api";
import { plural } from "@/lib/format";
import { EMPTY_SEARCH } from "@/lib/search";
import type { Place } from "@/lib/types";

const ResultsMap = dynamic(() => import("@/components/map/ResultsMap"), { ssr: false, loading: () => <Skeleton className="size-full" /> });

const HOST_SHARE = 0.97; // after the 3% host fee
const MAX_NIGHTS = 30;

/** The hero: average prices of real listings nearby, times the nights chosen. */
export function EarningsEstimate() {
  const money = useMoney();
  const [location, setLocation] = useState("Goa, India");
  const [nights, setNights] = useState(7);
  const { data: places } = useQuery({ queryKey: ["places"], queryFn: () => api.get<Place[]>("/places"), staleTime: Infinity });
  const { data } = useListings({ location, page_size: 50 });

  const listings = data?.items ?? [];
  const average = listings.reduce((sum, { base_price }) => sum + base_price, 0) / (listings.length || 1);
  const nightly = Math.round((average * HOST_SHARE) / 100) * 100; // whole rupees
  const filled = `${((nights - 1) / (MAX_NIGHTS - 1)) * 100}%`;

  return (
    <section className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 py-12 lg:grid-cols-2 lg:py-20">
      <div className="text-center">
        <h1 className="text-5xl leading-[1.1] font-bold tracking-tight text-balance md:text-[56px]">
          Your home could make <span className="text-rausch tabular-nums">{data ? money(nightly * nights) : "…"}</span> on Staybnb
        </h1>
        <p className="mt-6 font-medium"><span className="underline">{plural(nights, "night")}</span> · {money(nightly)}/night</p>
        <p className="mt-1 text-sm text-muted">
          An estimate from the average price of {plural(listings.length, "home")} in {location.split(",")[0]}, after fees
        </p>
        <input
          type="range" min={1} max={MAX_NIGHTS} value={nights} aria-label="Nights a month"
          onChange={(event) => setNights(Number(event.target.value))}
          className="knob mx-auto mt-8 block w-full max-w-xs"
          style={{ background: `linear-gradient(to right, var(--color-rausch) ${filled}, var(--line) ${filled})` }}
        />
        <label className="relative mx-auto mt-10 flex max-w-sm items-center rounded-full border border-line shadow-pill transition hover:shadow-card">
          <SearchIcon width={16} height={16} className="pointer-events-none absolute left-5 text-rausch" />
          <select aria-label="Where is your home?" value={location} onChange={(event) => setLocation(event.target.value)}
            className="w-full appearance-none rounded-full bg-transparent py-4 pr-12 pl-12 font-medium [&>option]:bg-surface">
            {(places ?? [{ name: "Goa", country: "India" }]).map(({ name, country }) => <option key={name}>{`${name}, ${country}`}</option>)}
          </select>
          <ChevronDown width={14} height={14} className="pointer-events-none absolute right-5" />
        </label>
      </div>
      <div className="h-[380px] overflow-hidden rounded-3xl shadow-card lg:h-[560px]">
        {/* Without a quoted stay, the pins show the price of one night. */}
        <ResultsMap listings={listings.map((listing) => ({ ...listing, price: null }))} activeId={null} search={EMPTY_SEARCH}
          followMap={false} onMove={() => undefined} wheelZoom={false} />
      </div>
    </section>
  );
}
