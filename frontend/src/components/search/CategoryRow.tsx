"use client";

import { useRef, useState } from "react";
import { CategoryIcon, ChevronLeft, ChevronRight } from "@/components/icons";
import { RoundButton } from "@/components/ui/Button";
import { useCategories } from "@/hooks/useListings";

interface CategoryRowProps {
  selected: string | null;
  onSelect: (slug: string | null) => void;
}

export function CategoryRow({ selected, onSelect }: CategoryRowProps) {
  const { data: categories = [] } = useCategories();
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  const scroll = (direction: number) => track.current?.scrollBy({ left: direction * 500, behavior: "smooth" });

  return (
    <div className="relative min-w-0 flex-1">
      <div
        ref={track}
        onScroll={({ currentTarget: el }) => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 })}
        className="flex h-[78px] gap-8 overflow-x-auto no-scrollbar"
      >
        {categories.map(({ slug, label }) => (
          <button
            key={slug}
            type="button"
            aria-pressed={selected === slug}
            onClick={() => onSelect(selected === slug ? null : slug)}
            className={`flex shrink-0 flex-col items-center justify-center gap-1.5 border-b-2 text-xs font-medium transition ${
              selected === slug ? "border-ink text-ink" : "border-transparent text-muted hover:border-line hover:text-ink"}`}
          >
            <CategoryIcon slug={slug} /> {label}
          </button>
        ))}
      </div>
      {!edge.start && (
        <div className="absolute inset-y-0 left-0 hidden items-center bg-gradient-to-r from-surface from-60% to-transparent pr-10 md:flex">
          <RoundButton aria-label="Previous categories" onClick={() => scroll(-1)} className="border border-line bg-surface"><ChevronLeft /></RoundButton>
        </div>
      )}
      {!edge.end && (
        <div className="absolute inset-y-0 right-0 hidden items-center bg-gradient-to-l from-surface from-60% to-transparent pl-10 md:flex">
          <RoundButton aria-label="More categories" onClick={() => scroll(1)} className="border border-line bg-surface"><ChevronRight /></RoundButton>
        </div>
      )}
    </div>
  );
}
