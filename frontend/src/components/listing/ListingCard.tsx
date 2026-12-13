"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight, HeartIcon, StarIcon } from "@/components/icons";
import { RoundButton } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/misc";
import { Photo } from "@/components/ui/Photo";
import { useHeart } from "@/hooks/useWishlists";
import { useMoney } from "@/hooks/useMoney";
import { cardHeading, dateRange, formatRating, plural } from "@/lib/format";
import { listingHref, type StaySearch } from "@/lib/search";
import type { ListingCardData } from "@/lib/types";

export function HeartButton({ listingId, title }: { listingId: number; title: string }) {
  const { saved, onClick } = useHeart(listingId);
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={`${saved ? "Remove" : "Save"} ${title}`}
      onClick={onClick}
      className="absolute top-2 right-2 grid size-8 place-items-center transition duration-250 ease-glide hover:scale-110 active:scale-85"
      style={{ "--heart-fill": "rgb(0 0 0 / 0.5)", "--heart-stroke": "#fff" } as React.CSSProperties}
    >
      <HeartIcon key={String(saved)} filled={saved} className={saved ? "animate-heart" : ""} />
    </button>
  );
}

interface PhotoCarouselProps {
  photos: string[];
  alt: string;
  width?: number;
}

/**
 * Swipe on touch screens, arrows on hover elsewhere. Only the cover loads at
 * first; the next photo loads once the visitor shows interest.
 */
export function PhotoCarousel({ photos, alt, width = 360 }: PhotoCarouselProps) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [loadedCount, setLoadedCount] = useState(1);
  const loadUpTo = (count: number) => setLoadedCount((current) => Math.max(current, count));
  const go = (step: number) => track.current?.scrollBy({ left: step * track.current.clientWidth, behavior: "smooth" });
  const arrow = "absolute top-1/2 z-10 -translate-y-1/2 bg-white/90 text-[#222] opacity-0 shadow-pill group-hover:opacity-100 focus-visible:opacity-100 disabled:hidden";

  return (
    <>
      <div
        ref={track}
        onPointerEnter={() => loadUpTo(2)}
        onScroll={({ currentTarget: el }) => {
          const next = Math.round(el.scrollLeft / el.clientWidth);
          setIndex(next);
          loadUpTo(next + 2);
        }}
        className="flex h-full snap-x snap-mandatory overflow-x-auto no-scrollbar"
      >
        {photos.map((photo, n) => (
          <div key={photo} className="h-full w-full shrink-0 snap-center bg-hair">
            {n < loadedCount && <Photo src={photo} alt={n === 0 ? alt : ""} width={width} className="size-full" />}
          </div>
        ))}
      </div>
      <RoundButton aria-label="Previous photo" disabled={index === 0} onClick={() => go(-1)} className={`${arrow} left-2`}><ChevronLeft /></RoundButton>
      <RoundButton aria-label="Next photo" disabled={index >= photos.length - 1} onClick={() => go(1)} className={`${arrow} right-2`}><ChevronRight /></RoundButton>
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1">
        {photos.map((photo, n) => <span key={photo} className={`size-1.5 rounded-full bg-white transition duration-300 ease-glide ${n === index ? "scale-115" : "scale-90 opacity-60"}`} />)}
      </div>
    </>
  );
}

interface ListingCardProps {
  listing: ListingCardData;
  search?: Partial<StaySearch>;
  /** "row" matches the two-line home page cards; "grid" adds title, beds and dates. */
  detail?: "row" | "grid";
  onHover?: (id: number | null) => void;
}

export function ListingCard({ listing, search, detail = "grid", onHover }: ListingCardProps) {
  const money = useMoney();
  const { price, check_in, check_out } = listing;
  const badge = listing.is_guest_favorite ? "Guest favourite" : listing.is_superhost ? "Superhost" : null;
  const searched = Boolean(search?.checkin);
  // Flexible searches can land on nearby dates, so link to the dates shown.
  const href = listingHref(listing.id, searched ? { ...search, checkin: check_in, checkout: check_out } : search);
  // The service fee is a share of the price, so the saving scales up with it.
  const undiscounted = price && price.discount > 0
    ? price.total_before_taxes + (price.discount * price.total_before_taxes) / (price.total_before_taxes - price.service_fee)
    : null;

  const rating = listing.rating !== null && (
    <span className="whitespace-nowrap"><StarIcon width={11} height={11} className="mr-0.5 inline align-[-1px]" /> {formatRating(listing.rating)}</span>
  );
  const priceText = price ? (
    <>
      {undiscounted && <s className="mr-1">{money(undiscounted)}</s>}
      <span className={detail === "grid" ? "font-semibold text-ink" : ""}>{money(price.total_before_taxes)}</span> for {plural(price.nights, "night")}
    </>
  ) : (
    <>{money(listing.base_price)} per night</>
  );

  return (
    <article className="group relative animate-fade" onMouseEnter={() => onHover?.(listing.id)} onMouseLeave={() => onHover?.(null)}>
      <div className="relative aspect-[20/19] overflow-hidden rounded-[18px]">
        <Link href={href} tabIndex={-1} aria-hidden="true" className="block h-full"><PhotoCarousel photos={listing.photos} alt={listing.title} width={detail === "row" ? 240 : 360} /></Link>
        {badge && <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-white/90 px-2.5 py-1 text-xs max-sm:px-2 max-sm:text-[10px] font-semibold text-[#222] shadow-pill">{badge}</span>}
        <HeartButton listingId={listing.id} title={listing.title} />
      </div>
      <Link href={href} className="mt-2.5 block text-sm">
        {detail === "row" ? (
          <>
            <h3 className="line-clamp-2 font-semibold">{cardHeading(listing)}</h3>
            <p className="text-xs text-muted">{priceText}{rating && <> · {rating}</>}</p>
          </>
        ) : (
          <>
            <div className="flex justify-between gap-2">
              <h3 className="truncate font-semibold">{cardHeading(listing)}</h3>
              {rating ? <span className="shrink-0">{rating} <span className="text-muted">({listing.review_count})</span></span> : <span className="shrink-0">★ New</span>}
            </div>
            <p className="truncate text-muted">{listing.title}</p>
            <p className="text-muted">{plural(listing.bedrooms, "bedroom")} · {plural(listing.beds, "bed")}</p>
            {check_in && check_out && <p className="text-muted">{dateRange(check_in, check_out)}</p>}
            <p className="mt-1.5 text-muted">{priceText}</p>
          </>
        )}
      </Link>
    </article>
  );
}

export function CardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[20/19] rounded-[18px]" />
      <Skeleton className="mt-3 h-4 w-3/4" />
      <Skeleton className="mt-2 h-3 w-1/2" />
    </div>
  );
}
