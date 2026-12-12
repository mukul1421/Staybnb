"use client";

import { useQuery } from "@tanstack/react-query";
import { PinIcon } from "@/components/icons";
import { api } from "@/lib/api";
import { plural } from "@/lib/format";
import type { Place } from "@/lib/types";

interface WherePanelProps {
  text: string;
  onPick: (location: string) => void;
}

/** Arrow keys move between options because each one is a real button. */
export function WherePanel({ text, onPick }: WherePanelProps) {
  const { data: places = [], isPending } = useQuery({
    queryKey: ["places", text],
    queryFn: () => api.get<Place[]>("/places", { q: text }),
    placeholderData: (previous) => previous,
  });

  return (
    <div
      onKeyDown={(event) => {
        if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
        event.preventDefault();
        const options = [...event.currentTarget.querySelectorAll("button")];
        const current = options.indexOf(document.activeElement as HTMLButtonElement);
        options[current + (event.key === "ArrowDown" ? 1 : -1)]?.focus();
      }}
    >
      <p className="px-4 pb-2 text-xs font-medium text-muted">Suggested destinations</p>
      {!isPending && places.length === 0 && <p className="px-4 py-3 text-muted">No places match “{text}”.</p>}
      {places.map((place) => (
        <button
          key={`${place.name}-${place.country}`}
          type="button"
          onClick={() => onPick(`${place.name}, ${place.country}`)}
          className="flex w-full items-center gap-4 rounded-xl px-4 py-2 text-left hover:bg-soft focus:bg-soft"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#fff1f3] text-rausch"><PinIcon /></span>
          <span>
            <span className="block font-medium">{place.name}, {place.country}</span>
            <span className="text-sm text-muted">{plural(place.listing_count, "home")} to explore</span>
          </span>
        </button>
      ))}
    </div>
  );
}
