"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "@/components/icons";
import { CardSkeleton, ListingCard } from "@/components/listing/ListingCard";
import { RoundButton } from "@/components/ui/Button";
import { useListings } from "@/hooks/useListings";
import { EMPTY_SEARCH, searchHref } from "@/lib/search";

interface ListingRowProps {
  title: string;
  subtitle?: string;
  location: string;
}

/** One home page shelf: a heading and a sideways-scrolling row of cards. */
export function ListingRow({ title, subtitle, location }: ListingRowProps) {
  const { data, isError } = useListings({ location, page_size: 10 });
  const track = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: false });
  if (isError || data?.items.length === 0) return null;

  const scroll = (direction: number) =>
    track.current?.scrollBy({ left: direction * track.current.clientWidth * 0.85, behavior: "smooth" });

  return (
    <section className="pt-10">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">
            <Link href={searchHref({ ...EMPTY_SEARCH, location })} className="inline-flex items-center gap-2">
              {title}
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[#f2f2f2]"><ArrowRight width={14} height={14} /></span>
            </Link>
          </h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        <div className="hidden gap-2 md:flex">
          <RoundButton aria-label={`Scroll ${title} back`} disabled={edge.start} onClick={() => scroll(-1)} className="size-7! bg-[#f2f2f2]"><ChevronLeft /></RoundButton>
          <RoundButton aria-label={`Scroll ${title} forward`} disabled={edge.end} onClick={() => scroll(1)} className="size-7! bg-[#f2f2f2]"><ChevronRight /></RoundButton>
        </div>
      </div>
      <div
        ref={track}
        onScroll={({ currentTarget: el }) => setEdge({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 })}
        className="-mx-6 flex snap-x gap-3 overflow-x-auto px-6 no-scrollbar [scroll-padding-inline:24px] md:mx-0 md:px-0 md:[scroll-padding-inline:0]"
      >
        {(data?.items ?? Array.from({ length: 7 }, () => null)).map((listing, n) => (
          <div key={listing?.id ?? n} className="w-[44%] shrink-0 snap-start sm:w-[calc((100%-36px)/4)] lg:w-[calc((100%-60px)/6)] xl:w-[calc((100%-72px)/7)]">
            {listing ? <ListingCard listing={listing} detail="row" /> : <CardSkeleton />}
          </div>
        ))}
      </div>
    </section>
  );
}
