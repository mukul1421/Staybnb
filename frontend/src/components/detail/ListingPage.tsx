"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { RangeCalendar, type DateSelection } from "@/components/calendar/RangeCalendar";
import { HeartIcon, ShareIcon } from "@/components/icons";
import { Reviews } from "@/components/reviews/Reviews";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorState, Rating, Skeleton } from "@/components/ui/misc";
import { useAvailability, useListing } from "@/hooks/useListing";
import { useHeart } from "@/hooks/useWishlists";
import { ApiError, errorMessage, toQueryString } from "@/lib/api";
import { dateRange, longDate, nightsBetween, placeHeading, plural } from "@/lib/format";
import { EMPTY_SEARCH, readStay, searchHref, stayQuery, type Guests } from "@/lib/search";
import type { Availability, ListingDetailData } from "@/lib/types";
import { useUi } from "@/stores/ui";
import { BookingCard, MobileBookingBar } from "./BookingCard";
import { Gallery } from "./Gallery";
import {
  Amenities, Description, FavouriteBanner, Highlights, HostRow, Location, MeetHost, SECTION,
  SleepingArrangements, ThingsToKnow,
} from "./sections";

const WRAP = "mx-auto max-w-[1120px] px-6";

export function ListingPage({ id }: { id: number }) {
  const { data, error, refetch } = useListing(id);
  if (error instanceof ApiError && error.status === 404) {
    return (
      <main className={WRAP}>
        <EmptyState
          title="This listing isn't available"
          action={<Link href="/homes" className="rounded-lg bg-ink px-6 py-3 font-semibold text-surface">Browse other homes</Link>}
        >
          It may have been removed or unlisted by the host.
        </EmptyState>
      </main>
    );
  }
  if (error) {
    return <main className={WRAP}><ErrorState message={errorMessage(error)} onRetry={() => refetch()} /></main>;
  }
  if (!data) {
    return (
      <main className={`${WRAP} space-y-6 pt-8`} aria-busy="true">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="aspect-[2.1] rounded-xl" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-40 w-2/3" />
      </main>
    );
  }
  return <LoadedListing listing={data} />;
}

function LoadedListing({ listing }: { listing: ListingDetailData }) {
  const stay = readStay(useSearchParams());
  const { data: availability } = useAvailability(listing.id);
  // With no dates in the link, start from the next open stay.
  const [dates, setDates] = useState<DateSelection>(
    stay.checkin
      ? { checkin: stay.checkin, checkout: stay.checkout }
      : { checkin: listing.check_in, checkout: listing.check_out },
  );
  const [guests, setGuests] = useState<Guests>({
    adults: Math.max(1, stay.adults),
    children: stay.children,
    infants: stay.infants,
    pets: stay.pets,
  });

  /** Keeps the link shareable without triggering a navigation. */
  const syncUrl = (nextDates: DateSelection, nextGuests: Guests) => {
    const complete = nextDates.checkout ? nextDates : { checkin: null, checkout: null };
    const query = toQueryString(stayQuery({ ...complete, ...nextGuests }));
    window.history.replaceState(null, "", window.location.pathname + query);
  };
  const onDates = (next: DateSelection) => {
    setDates(next);
    syncUrl(next, guests);
  };
  const onGuests = (next: Guests) => {
    setGuests(next);
    syncUrl(dates, next);
  };
  const booking = { listing, availability, ...dates, guests, onDates, onGuests };

  return (
    <main className={`${WRAP} max-lg:pb-24`}>
      <StickyNav />
      <div className="flex flex-col-reverse md:flex-col">
        <div className="flex items-start justify-between gap-6 pt-6 pb-4">
          <h1 className="text-2xl font-semibold md:text-[26px]">{listing.title}</h1>
          <ShareAndSave listing={listing} />
        </div>
        <Gallery photos={listing.photos} title={listing.title} />
      </div>

      <div className="grid gap-x-24 lg:grid-cols-[1fr_370px]">
        <div className="min-w-0">
          <Overview listing={listing} />
          <FavouriteBanner listing={listing} />
          <HostRow listing={listing} />
          <Highlights listing={listing} />
          <Description listing={listing} />
          <SleepingArrangements listing={listing} />
          <Amenities listing={listing} />
          <AvailabilitySection listing={listing} availability={availability} dates={dates} onDates={onDates} />
        </div>
        <aside className="max-lg:hidden">
          <div className="sticky top-28 py-8"><BookingCard {...booking} /></div>
        </aside>
      </div>

      <div className="lg:border-t lg:border-line"><Reviews listing={listing} /></div>
      <Location listing={listing} />
      <MeetHost listing={listing} />
      <ThingsToKnow listing={listing} checkin={dates.checkin} />
      <Breadcrumb listing={listing} />
      <MobileBookingBar {...booking} />
    </main>
  );
}

function Overview({ listing }: { listing: ListingDetailData }) {
  const facts = [
    plural(listing.max_guests, "guest"),
    plural(listing.bedrooms, "bedroom"),
    plural(listing.beds, "bed"),
    plural(listing.bathrooms, "bathroom"),
  ];
  return (
    <div className="pt-4 md:pt-8">
      <h2 className="text-[22px] font-semibold">
        {placeHeading(listing.privacy_type, listing.property_type)} in {listing.city}, {listing.country}
      </h2>
      <p>{facts.join(" · ")}</p>
      {!listing.is_guest_favorite && (
        <p className="mt-2 font-semibold">
          <Rating value={listing.rating} />
          {listing.review_count > 0 && (
            <> · <a href="#reviews" className="underline">{plural(listing.review_count, "review")}</a></>
          )}
        </p>
      )}
    </div>
  );
}

interface AvailabilitySectionProps {
  listing: ListingDetailData;
  availability: Availability | undefined;
  dates: DateSelection;
  onDates: (dates: DateSelection) => void;
}

function AvailabilitySection({ listing, availability, dates, onDates }: AvailabilitySectionProps) {
  const { checkin, checkout } = dates;
  let heading = "Select check-in date";
  let hint = "Add your travel dates for exact pricing";
  if (checkin && checkout) {
    heading = `${plural(nightsBetween(checkin, checkout), "night")} in ${listing.city}`;
    hint = dateRange(checkin, checkout);
  } else if (checkin) {
    heading = "Select checkout date";
    hint = `Check-in ${longDate(checkin)} · Minimum stay ${plural(listing.min_nights, "night")}`;
  }
  return (
    <section className={`${SECTION} lg:border-b-0`}>
      <h2 className="text-xl font-semibold">{heading}</h2>
      <p className="mt-1 mb-6 text-sm text-muted">{hint}</p>
      <RangeCalendar {...dates} availability={availability} onChange={onDates} />
      <div className="mt-4 text-right">
        <Button look="link" onClick={() => onDates({ checkin: null, checkout: null })}>Clear dates</Button>
      </div>
    </section>
  );
}

function Breadcrumb({ listing: { city, country } }: { listing: ListingDetailData }) {
  const crumbs = [
    ["Homes", "/homes"],
    [country, searchHref({ ...EMPTY_SEARCH, location: country })],
    [city, searchHref({ ...EMPTY_SEARCH, location: `${city}, ${country}` })],
  ];
  return (
    <nav aria-label="Breadcrumb" className="flex gap-2 text-sm">
      {crumbs.map(([label, href], n) => (
        <span key={href}>{n > 0 && "› "}<Link href={href} className="underline">{label}</Link></span>
      ))}
    </nav>
  );
}

function ShareAndSave({ listing }: { listing: ListingDetailData }) {
  const { saved, onClick } = useHeart(listing.id);
  const toast = useUi((state) => state.toast);
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast("Link copied");
    } catch {
      toast("Couldn't copy the link. Copy it from the address bar.");
    }
  };
  const button = "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium underline hover:bg-soft";
  return (
    <div className="flex shrink-0">
      <button type="button" onClick={share} className={button}>
        <ShareIcon width={17} height={17} /><span className="max-sm:sr-only">Share</span>
      </button>
      <button type="button" aria-pressed={saved} onClick={onClick} className={button}>
        <HeartIcon filled={saved} width={17} height={17} /><span className="max-sm:sr-only">{saved ? "Saved" : "Save"}</span>
      </button>
    </div>
  );
}

/** Section links that cover the main header once the gallery is out of view. */
function StickyNav() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () =>
      setVisible((document.getElementById("photos")?.getBoundingClientRect().bottom ?? 1) < 0);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  if (!visible) return null;
  return (
    <nav aria-label="Listing sections" className="fixed inset-x-0 top-0 z-30 hidden animate-fade border-b border-line bg-surface md:block">
      <div className={`${WRAP} flex h-20 gap-6 text-sm font-semibold`}>
        {["Photos", "Amenities", "Reviews", "Location"].map((name) => (
          <a key={name} href={`#${name.toLowerCase()}`} className="flex items-center border-b-4 border-transparent hover:border-ink">
            {name}
          </a>
        ))}
      </div>
    </nav>
  );
}
