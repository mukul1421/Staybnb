"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { AmenityIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useAmenities, useListings } from "@/hooks/useListings";
import { useMoney } from "@/hooks/useMoney";
import { api, type Query } from "@/lib/api";
import { plural } from "@/lib/format";
import { filterQuery, NO_FILTERS, type Filters } from "@/lib/filters";

const FIRST_AMENITIES = ["Wifi", "Kitchen", "Washer", "Dryer", "Air conditioning", "Heating", "Dedicated workspace", "TV", "Pool", "Free parking"];
const PROPERTY_TYPES = ["House", "Apartment", "Villa", "Guesthouse", "Cabin", "Hotel", "Farm stay", "Tent"];
const LANGUAGES = ["English", "Hindi", "French", "Japanese", "Portuguese", "Tamil"];

const Section = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <section className="border-b border-hair py-8 first:pt-0 last:border-0 last:pb-0">
    <h3 className="text-lg font-semibold">{title}</h3>
    {hint && <p className="text-sm text-muted">{hint}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-sm transition ${active ? "border-ink bg-soft ring-1 ring-ink" : "border-line hover:border-ink"}`}>
      {children}
    </button>
  );
}

function toggled<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((other) => other !== item) : [...list, item];
}

interface PriceRangeProps {
  min: number;
  max: number;
  histogram: { start: number; count: number }[];
  low: number | null;
  high: number | null;
  onChange: (low: number | null, high: number | null) => void;
}

/** Two native range inputs share one track. Each end means "no limit". */
function PriceRange({ min, max, histogram, low, high, onChange }: PriceRangeProps) {
  const money = useMoney();
  const from = Math.max(min, Math.min(low ?? min, max));
  const to = Math.min(max, Math.max(high ?? max, min));
  const tallest = Math.max(1, ...histogram.map((bucket) => bucket.count));
  const percent = (value: number) => (max > min ? ((value - min) / (max - min)) * 100 : 0);
  const slider = "pointer-events-none absolute inset-x-0 top-0 h-0 w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border [&::-moz-range-thumb]:border-line [&::-moz-range-thumb]:bg-white [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:cursor-grab [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border [&::-webkit-slider-thumb]:border-line [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-pill";
  const limits = { min, max, step: 1 };

  return (
    <div className="px-3">
      <div aria-hidden="true" className="flex h-16 items-end gap-0.5">
        {histogram.map(({ start, count }) => (
          <span key={start} style={{ height: `${(count / tallest) * 100}%` }} className={`flex-1 rounded-t-sm ${start >= from && start <= to ? "bg-rausch" : "bg-line"}`} />
        ))}
      </div>
      <div className="relative h-0.5 bg-line">
        <span className="absolute h-full bg-rausch" style={{ left: `${percent(from)}%`, right: `${100 - percent(to)}%` }} />
        <input type="range" {...limits} aria-label="Minimum price" aria-valuetext={money(from)} value={from} className={slider}
          onChange={(event) => { const value = Math.min(Number(event.target.value), to); onChange(value <= min ? null : value, high); }} />
        <input type="range" {...limits} aria-label="Maximum price" aria-valuetext={money(to)} value={to} className={slider}
          onChange={(event) => { const value = Math.max(Number(event.target.value), from); onChange(low, value >= max ? null : value); }} />
      </div>
      <div className="mt-8 flex justify-between text-center text-sm">
        {([["Minimum", from], ["Maximum", to]] as const).map(([label, value]) => (
          <div key={label}><div className="text-xs text-muted">{label}</div><div className="mt-1 rounded-full border border-line px-5 py-2.5">{money(value)}{value === max && label === "Maximum" ? "+" : ""}</div></div>
        ))}
      </div>
    </div>
  );
}

interface FiltersModalProps {
  initial: Filters;
  /** Location, dates, guests and category: everything that isn't a filter. */
  base: Query;
  hasDates: boolean;
  onApply: (filters: Filters) => void;
  onClose: () => void;
}

export function FiltersModal({ initial, base, hasDates, onApply, onClose }: FiltersModalProps) {
  const [filters, setFilters] = useState(initial);
  const [allAmenities, setAllAmenities] = useState(false);
  const { data: amenities = [] } = useAmenities();
  const set = (change: Partial<Filters>) => setFilters((current) => ({ ...current, ...change }));

  // The histogram covers every price, so it must not move with the sliders.
  const { data: range } = useListings({ ...base, ...filterQuery({ ...filters, min_price: null, max_price: null }), page_size: 1 });
  const query = { ...base, ...filterQuery(filters) };
  const { data: result } = useQuery({
    queryKey: ["listing-count", query],
    queryFn: () => api.get<{ count: number }>("/listings/count", query),
    placeholderData: keepPreviousData,
  });

  const accessibility = amenities.filter((amenity) => amenity.group === "Accessibility");
  const general = amenities.filter((amenity) => amenity.group !== "Accessibility" && amenity.name !== "Self check-in");
  const shown = allAmenities ? general : general.filter((amenity) => FIRST_AMENITIES.includes(amenity.name));
  const toggles: [keyof Filters, string][] = [["instant_book", "Instant Book"], ["self_check_in", "Self check-in"], ["free_cancellation", "Free cancellation"], ["allows_pets", "Allows pets"]];
  const standouts: [keyof Filters, string][] = [["guest_favorite", "Guest favourites"], ["superhost", "Superhost"], ["luxe", "Luxe"]];

  const amenityChips = (list: typeof amenities) => (
    <div className="flex flex-wrap gap-3">
      {list.map((amenity) => (
        <Chip key={amenity.id} active={filters.amenities.includes(amenity.id)} onClick={() => set({ amenities: toggled(filters.amenities, amenity.id) })}>
          <AmenityIcon name={amenity.icon_key} width={20} height={20} /> {amenity.name}
        </Chip>
      ))}
    </div>
  );
  const flagChips = (list: [keyof Filters, string][]) => (
    <div className="flex flex-wrap gap-3">
      {list.map(([key, label]) => <Chip key={key} active={Boolean(filters[key])} onClick={() => set({ [key]: !filters[key] })}>{label}</Chip>)}
    </div>
  );

  return (
    <Modal title="Filters" onClose={onClose} footer={
      <>
        <button type="button" className="font-semibold underline" onClick={() => setFilters(NO_FILTERS)}>Clear all</button>
        <Button look="dark" disabled={result?.count === 0} onClick={() => onApply(filters)}>
          {result?.count === 0 ? "No exact matches" : `Show ${plural(result?.count ?? 0, "place")}`}
        </Button>
      </>
    }>
      <Section title="Type of place">
        <div className="flex rounded-xl border border-line p-1">
          {([[null, "Any type"], ["room", "Room"], ["entire", "Entire home"]] as const).map(([value, label]) => (
            <button key={label} type="button" aria-pressed={filters.type_of_place === value} onClick={() => set({ type_of_place: value })}
              className={`flex-1 rounded-lg py-3 text-sm font-semibold ${filters.type_of_place === value ? "bg-soft ring-2 ring-ink" : "hover:bg-soft"}`}>{label}</button>
          ))}
        </div>
      </Section>
      <Section title="Price range" hint={hasDates ? "Trip price, includes all fees before taxes" : "Nightly price before fees and taxes"}>
        {range && range.price_max > range.price_min ? (
          <PriceRange min={range.price_min} max={range.price_max} histogram={range.price_histogram} low={filters.min_price} high={filters.max_price}
            onChange={(min_price, max_price) => set({ min_price, max_price })} />
        ) : <p className="text-sm text-muted">Not enough places to show a range.</p>}
      </Section>
      <Section title="Rooms and beds">
        {(["bedrooms", "beds", "bathrooms"] as const).map((key) => (
          <div key={key} className="mb-5 last:mb-0">
            <div className="mb-2 capitalize">{key}</div>
            <div className="flex gap-2 overflow-x-auto p-0.5 no-scrollbar">
              {Array.from({ length: 9 }, (_, n) => <Chip key={n} active={filters[key] === n} onClick={() => set({ [key]: n })}>{n === 0 ? "Any" : n === 8 ? "8+" : n}</Chip>)}
            </div>
          </div>
        ))}
      </Section>
      <Section title="Amenities">
        {amenityChips(shown)}
        <button type="button" className="mt-4 font-semibold underline" onClick={() => setAllAmenities(!allAmenities)}>Show {allAmenities ? "less" : "more"}</button>
      </Section>
      <Section title="Booking options">{flagChips(toggles)}</Section>
      <Section title="Standout stays">{flagChips(standouts)}</Section>
      <Section title="Property type">
        <div className="flex flex-wrap gap-3">{PROPERTY_TYPES.map((type) => <Chip key={type} active={filters.property_types.includes(type)} onClick={() => set({ property_types: toggled(filters.property_types, type) })}>{type}</Chip>)}</div>
      </Section>
      <Section title="Accessibility features">{amenityChips(accessibility)}</Section>
      <Section title="Host language">
        <div className="flex flex-wrap gap-3">{LANGUAGES.map((name) => <Chip key={name} active={filters.host_languages.includes(name)} onClick={() => set({ host_languages: toggled(filters.host_languages, name) })}>{name}</Chip>)}</div>
      </Section>
    </Modal>
  );
}
