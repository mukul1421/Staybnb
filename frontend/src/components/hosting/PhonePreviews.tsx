"use client";

import type { ReactNode } from "react";
import { HeartIcon, SearchIcon } from "@/components/icons";
import { Photo } from "@/components/ui/Photo";
import { useListings } from "@/hooks/useListings";
import { useMoney } from "@/hooks/useMoney";
import { cardHeading, formatRating, plural } from "@/lib/format";

/** Two phones drawn in HTML, filled with real listings. */
export function PhonePreviews() {
  const money = useMoney();
  const { data } = useListings({ location: "Udaipur, India", page_size: 5 });
  const [first, ...others] = data?.items ?? [];
  if (!first) return null;
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Preview title="A page that sells itself" text="Your photos, amenities and reviews, laid out for you.">
        <Photo src={first.photos[0]} alt="" width={300} className="h-56 w-full" />
        <div className="relative -mt-5 rounded-t-3xl bg-surface p-5 text-center">
          <p className="text-lg leading-tight font-semibold">{first.title}</p>
          <p className="mt-2 text-xs text-muted">{cardHeading(first)}</p>
          <p className="text-xs text-muted">{plural(first.max_guests, "guest")} · {plural(first.bedrooms, "bedroom")} · {plural(first.beds, "bed")}</p>
          <p className="mt-4 flex justify-center gap-6 border-y border-hair py-3 text-sm font-semibold">
            <span>{first.rating === null ? "New" : `${formatRating(first.rating)} ★`}</span><span>{plural(first.review_count, "review")}</span>
          </p>
        </div>
      </Preview>
      <Preview title="Seen by the right guests" text="Your home appears when people search your area and dates.">
        <div className="p-4 pt-10">
          <p className="flex items-center justify-center gap-2 rounded-full border border-hair py-3 text-xs font-semibold shadow-pill"><SearchIcon width={12} height={12} /> Start your search</p>
          <p className="mt-5 mb-3 text-sm font-semibold">Lakeside stays in Udaipur</p>
          <div className="grid grid-cols-2 gap-3">
            {others.map((listing) => (
              <div key={listing.id} className="relative text-xs">
                <Photo src={listing.photos[0]} alt="" width={140} className="aspect-square w-full rounded-xl" />
                <HeartIcon width={16} height={16} className="absolute top-2 right-2 text-white" />
                <p className="mt-1 truncate font-medium">{cardHeading(listing)}</p>
                <p className="text-muted">{money(listing.base_price)} a night</p>
              </div>
            ))}
          </div>
        </div>
      </Preview>
    </div>
  );
}

const Preview = ({ title, text, children }: { title: string; text: string; children: ReactNode }) => (
  <figure className="reveal text-center">
    <div aria-hidden="true" className="flex justify-center overflow-hidden rounded-3xl bg-soft pt-10">
      <div className="h-96 w-64 overflow-hidden rounded-t-[40px] border-[7px] border-b-0 border-[#222] bg-surface shadow-card">{children}</div>
    </div>
    <figcaption className="mt-5"><span className="block text-lg font-semibold">{title}</span><span className="text-muted">{text}</span></figcaption>
  </figure>
);
