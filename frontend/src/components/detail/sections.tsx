"use client";

import { format, parseISO, subDays } from "date-fns";
import dynamic from "next/dynamic";
import { useState, type ReactNode } from "react";
import { AmenityIcon, CalendarIcon, ChevronRight, LaurelIcon, MedalIcon, PinIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Avatar, Skeleton, Stars } from "@/components/ui/misc";
import { Modal } from "@/components/ui/Modal";
import { useAmenities } from "@/hooks/useListings";
import { clockTime, firstName, formatRating, plural, POLICY_TEXT } from "@/lib/format";
import type { Amenity, ListingDetailData } from "@/lib/types";

const AreaMap = dynamic(() => import("@/components/map/AreaMap"), {
  ssr: false,
  loading: () => <Skeleton className="size-full rounded-none" />,
});

export const SECTION = "border-b border-line py-8";

interface SectionProps {
  listing: ListingDetailData;
}

const hasAmenity = (listing: ListingDetailData, name: string) =>
  listing.amenities.some((amenity) => amenity.name === name);

/** A "Show more" link that opens the full version in a dialog. */
function ShowMore({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-4 flex items-center gap-1 font-semibold underline">
        Show more <ChevronRight width={14} height={14} />
      </button>
      {open && <Modal title={title} onClose={() => setOpen(false)}>{children}</Modal>}
    </>
  );
}

export function FavouriteBanner({ listing }: SectionProps) {
  if (!listing.is_guest_favorite || listing.rating === null) return null;
  return (
    <a href="#reviews" className="mt-8 flex items-center justify-between gap-4 rounded-xl border border-line px-6 py-5">
      <span className="flex items-center gap-1 text-center text-lg leading-5 font-semibold">
        <LaurelIcon /> Guest<br />favourite <LaurelIcon flip />
      </span>
      <span className="hidden max-w-60 font-medium sm:block">
        One of the most loved homes on Staybnb, according to guests
      </span>
      <span className="flex items-center gap-5 text-center">
        <span>
          <span className="block text-xl font-semibold">{formatRating(listing.rating)}</span>
          <Stars value={listing.rating} />
        </span>
        <span className="border-l border-line pl-5">
          <span className="block text-xl font-semibold">{listing.review_count}</span>
          <span className="text-xs underline">Reviews</span>
        </span>
      </span>
    </a>
  );
}

export function HostRow({ listing: { host } }: SectionProps) {
  return (
    <div className={`flex items-center gap-5 ${SECTION}`}>
      <Avatar name={host.name} src={host.avatar_url} size={44} />
      <div>
        <h3 className="font-semibold">Hosted by {firstName(host.name)}</h3>
        <p className="text-sm text-muted">
          {host.is_superhost && "Superhost · "}
          {host.years_hosting ? `${plural(host.years_hosting, "year")} hosting` : "New host"}
        </p>
      </div>
    </div>
  );
}

export function Highlights({ listing }: SectionProps) {
  const policy = POLICY_TEXT[listing.cancellation_policy];
  const locationScore = listing.category_averages.location ?? 0;
  const options = [
    {
      show: hasAmenity(listing, "Self check-in"),
      icon: <AmenityIcon name="key" />,
      title: "Self check-in",
      text: "Let yourself in whenever you arrive.",
    },
    {
      show: listing.host.is_superhost,
      icon: <MedalIcon />,
      title: `${firstName(listing.host.name)} is a Superhost`,
      text: "Superhosts are experienced, highly rated hosts.",
    },
    {
      show: locationScore >= 4.8,
      icon: <PinIcon />,
      title: "Great location",
      text: `Guests gave the location ${locationScore.toFixed(1)} out of 5.`,
    },
    {
      show: policy.days <= 5,
      icon: <CalendarIcon />,
      title: "Free cancellation",
      text: `Get a full refund if you cancel at least ${plural(policy.days, "day")} before check-in.`,
    },
    {
      show: hasAmenity(listing, "Dedicated workspace"),
      icon: <AmenityIcon name="workspace" />,
      title: "Dedicated workspace",
      text: "A good spot for getting things done.",
    },
  ];
  const shown = options.filter((option) => option.show).slice(0, 3);
  if (shown.length === 0) return null;
  return (
    <ul className={`space-y-6 ${SECTION}`}>
      {shown.map(({ icon, title, text }) => (
        <li key={title} className="flex gap-6">
          {icon}
          <div>
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Description({ listing }: SectionProps) {
  return (
    <section className={SECTION}>
      <p className="line-clamp-5 whitespace-pre-line">{listing.description}</p>
      <ShowMore title="About this space">
        <p className="whitespace-pre-line">{listing.description}</p>
      </ShowMore>
    </section>
  );
}

export function SleepingArrangements({ listing }: SectionProps) {
  if (listing.rooms.length === 0) return null;
  return (
    <section className={SECTION}>
      <h2 className="mb-6 text-xl font-semibold">Where you&apos;ll sleep</h2>
      <div className="flex gap-4 overflow-x-auto no-scrollbar">
        {listing.rooms.map((room) => (
          <div key={room.name} className="w-44 shrink-0 rounded-xl border border-line p-6">
            <AmenityIcon name="crib" width={28} height={28} />
            <h3 className="mt-4 font-semibold">{room.name}</h3>
            <p className="text-sm">{room.bed_types.join(", ")}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function AmenityRow({ amenity, missing = false }: { amenity: Amenity; missing?: boolean }) {
  return (
    <li className={`flex items-center gap-4 ${missing ? "text-muted line-through" : ""}`}>
      <AmenityIcon name={amenity.icon_key} /> {amenity.name}
    </li>
  );
}

const PREVIEW_AMENITIES = 10;

export function Amenities({ listing }: SectionProps) {
  const { data: everything = [] } = useAmenities();
  const [open, setOpen] = useState(false);
  const owned = new Set(listing.amenities.map((amenity) => amenity.id));
  // Guests should notice a missing alarm, so those are listed as not included.
  const missing = everything.filter((amenity) => amenity.group === "Home safety" && !owned.has(amenity.id));
  const groups = [...new Set(listing.amenities.map((amenity) => amenity.group))];

  return (
    <section id="amenities" className={SECTION}>
      <h2 className="mb-6 text-xl font-semibold">What this place offers</h2>
      <ul className="grid gap-4 sm:grid-cols-2">
        {listing.amenities.slice(0, PREVIEW_AMENITIES - missing.length).map((amenity) => (
          <AmenityRow key={amenity.id} amenity={amenity} />
        ))}
        {missing.map((amenity) => <AmenityRow key={amenity.id} amenity={amenity} missing />)}
      </ul>
      <Button look="soft" className="mt-8" onClick={() => setOpen(true)}>
        Show all {listing.amenities.length} amenities
      </Button>
      {open && (
        <Modal title="What this place offers" onClose={() => setOpen(false)} width="max-w-[780px]">
          {groups.map((group) => (
            <AmenityGroup key={group} title={group} amenities={listing.amenities.filter((amenity) => amenity.group === group)} />
          ))}
          {missing.length > 0 && <AmenityGroup title="Not included" amenities={missing} missing />}
        </Modal>
      )}
    </section>
  );
}

function AmenityGroup({ title, amenities, missing }: { title: string; amenities: Amenity[]; missing?: boolean }) {
  return (
    <div className="mb-8">
      <h3 className="mb-2 text-lg font-semibold">{title}</h3>
      <ul className="divide-y divide-hair [&>li]:py-4">
        {amenities.map((amenity) => <AmenityRow key={amenity.id} amenity={amenity} missing={missing} />)}
      </ul>
    </div>
  );
}

export function Location({ listing }: SectionProps) {
  return (
    <section id="location" className="border-b border-line py-12">
      <h2 className="mb-6 text-xl font-semibold">Where you&apos;ll be</h2>
      <div className="h-[420px] overflow-hidden rounded-xl">
        <AreaMap lat={listing.lat} lng={listing.lng} />
      </div>
      <h3 className="mt-6 font-semibold">{[...new Set([listing.city, listing.region, listing.country])].join(", ")}</h3>
      <p className="mt-2 max-w-2xl">{listing.neighbourhood_text}</p>
      <p className="mt-2 text-sm text-muted">You&apos;ll get the exact address once your booking is confirmed.</p>
    </section>
  );
}

export function MeetHost({ listing: { host } }: SectionProps) {
  const name = firstName(host.name);
  const [messaging, setMessaging] = useState(false);
  const stats = [
    { label: host.review_count === 1 ? "Review" : "Reviews", value: String(host.review_count) },
    ...(host.rating !== null ? [{ label: "Rating", value: `${formatRating(host.rating)}★` }] : []),
    host.years_hosting
      ? { label: host.years_hosting === 1 ? "Year hosting" : "Years hosting", value: String(host.years_hosting) }
      : { label: "Host", value: "New" },
  ];
  return (
    <section className="border-b border-line py-12">
      <h2 className="mb-6 text-xl font-semibold">Meet your host</h2>
      <div className="grid gap-10 rounded-3xl bg-[#f7f5f2] p-6 text-[#222] md:grid-cols-[380px_1fr] md:p-10">
        <div className="flex items-center justify-around self-start rounded-3xl bg-white p-8 shadow-card">
          <div className="flex flex-col items-center">
            <Avatar name={host.name} src={host.avatar_url} size={104} />
            <div className="mt-2 text-2xl font-bold">{name}</div>
            {host.is_superhost && (
              <div className="flex items-center gap-1 text-sm font-medium"><MedalIcon width={14} height={14} /> Superhost</div>
            )}
          </div>
          <dl className="divide-y divide-line">
            {stats.map(({ label, value }) => (
              <div key={label} className="flex flex-col-reverse py-2.5">
                <dt className="text-xs">{label}</dt>
                <dd className="text-xl font-bold">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="space-y-5">
          <p>{host.bio || `${name} hasn't written an introduction yet.`}</p>
          {host.languages.length > 0 && <p>Speaks {host.languages.join(" and ")}</p>}
          <div>
            <h3 className="font-semibold">Host details</h3>
            <p>Response rate: {host.response_rate}%</p>
            <p>Responds within {host.response_rate >= 95 ? "an hour" : "a few hours"}</p>
          </div>
          <Button look="dark" onClick={() => setMessaging(true)}>Message host</Button>
          <p className="border-t border-line pt-4 text-xs text-[#6a6a6a]">
            To help protect your payment, always use Staybnb to send money and communicate with hosts.
          </p>
        </div>
      </div>
      {messaging && (
        <Modal title={`Message ${name}`} onClose={() => setMessaging(false)}>
          <p className="py-6 text-center">
            Messaging is coming soon. If you&apos;re sending a booking request, you can include a note at checkout.
          </p>
        </Modal>
      )}
    </section>
  );
}

export function ThingsToKnow({ listing, checkin }: SectionProps & { checkin: string | null }) {
  const policy = POLICY_TEXT[listing.cancellation_policy];
  const deadline = checkin ? subDays(parseISO(checkin), policy.days) : null;
  let cancellation = "Add your trip dates to see the cancellation details.";
  if (deadline) {
    cancellation = deadline > new Date()
      ? `Free cancellation before ${format(deadline, "d MMMM")}.`
      : "The free cancellation period for these dates has passed.";
  }
  const alarm = (name: string) => (hasAmenity(listing, name) ? name : `${name} not reported`);

  const columns = [
    {
      title: "Cancellation policy",
      items: [cancellation, `${policy.name} policy`],
      more: [...policy.rules, "Full refund within 24 hours of booking, if you book at least 7 days before check-in."],
    },
    {
      title: "House rules",
      items: [
        `Check-in after ${clockTime(listing.check_in_time)}`,
        `Checkout before ${clockTime(listing.check_out_time)}`,
        `${plural(listing.max_guests, "guest")} maximum`,
      ],
      more: [
        ...listing.house_rules,
        listing.pets_allowed ? "Pets allowed" : "No pets",
        hasAmenity(listing, "Smoking allowed") ? "Smoking allowed" : "No smoking",
      ],
    },
    {
      title: "Safety & property",
      items: [alarm("Carbon monoxide alarm"), alarm("Smoke alarm")],
      more: listing.safety,
    },
  ];
  return (
    <section className="py-12">
      <h2 className="mb-6 text-xl font-semibold">Things to know</h2>
      <div className="grid gap-8 md:grid-cols-3">
        {columns.map(({ title, items, more }) => (
          <div key={title}>
            <h3 className="mb-3 font-semibold">{title}</h3>
            <ul className="space-y-2">{items.map((item) => <li key={item}>{item}</li>)}</ul>
            <ShowMore title={title}>
              <ul className="divide-y divide-hair [&>li]:py-4">
                {[...items, ...more].map((item) => <li key={item}>{item}</li>)}
              </ul>
            </ShowMore>
          </div>
        ))}
      </div>
    </section>
  );
}
