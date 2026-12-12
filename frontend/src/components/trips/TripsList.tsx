"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/misc";
import { Photo } from "@/components/ui/Photo";
import { api, errorMessage } from "@/lib/api";
import { dateRange, firstName } from "@/lib/format";
import type { Booking } from "@/lib/types";
import { Countdown, StatusChip } from "./status";

const TABS = ["upcoming", "past", "cancelled"] as const;
type Tab = (typeof TABS)[number];

const EMPTY: Record<Tab, { title: string; text: string }> = {
  upcoming: { title: "No trips booked... yet!", text: "Time to dust off your bags and start planning your next adventure." },
  past: { title: "No past trips", text: "Once you've stayed somewhere, it will show up here." },
  cancelled: { title: "Nothing cancelled", text: "Cancelled, declined and expired bookings appear here." },
};

export function TripsList() {
  const [tab, setTab] = useState<Tab>("upcoming");
  const { data: trips, error, refetch } = useQuery({
    queryKey: ["trips", tab],
    queryFn: () => api.get<Booking[]>("/bookings/me", { tab }),
    staleTime: 0,
  });

  return (
    <>
      <h1 className="text-[32px] font-semibold">Trips</h1>
      <div role="tablist" aria-label="Trips" className="mt-6 mb-8 flex gap-8 border-b border-line">
        {TABS.map((name) => (
          <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => setTab(name)}
            className={`-mb-px border-b-2 pb-3 font-medium capitalize ${tab === name ? "border-ink" : "border-transparent text-muted hover:text-ink"}`}>{name}</button>
        ))}
      </div>
      {error ? <ErrorState message={errorMessage(error)} onRetry={() => refetch()} /> : !trips ? (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{[0, 1, 2].map((n) => <Skeleton key={n} className="h-72 rounded-2xl" />)}</div>
      ) : trips.length === 0 ? (
        <EmptyState title={EMPTY[tab].title} action={<Link href="/" className="rounded-lg border border-ink px-6 py-3 font-semibold hover:bg-soft">Start searching</Link>}>{EMPTY[tab].text}</EmptyState>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{trips.map((trip) => <TripCard key={trip.id} trip={trip} />)}</div>
      )}
    </>
  );
}

function TripCard({ trip }: { trip: Booking }) {
  return (
    <Link href={`/trips/${trip.confirmation_code}`} className="block overflow-hidden rounded-2xl border border-line transition hover:shadow-card">
      {trip.listing_photo && <Photo src={trip.listing_photo} alt="" className="aspect-[16/10] w-full" />}
      <div className="p-5">
        <StatusChip status={trip.status} />
        <h2 className="mt-3 text-lg font-semibold">{trip.city}</h2>
        <p className="truncate">{trip.listing_title}</p>
        <p className="text-muted">{dateRange(trip.check_in, trip.check_out)} · Hosted by {firstName(trip.host_name)}</p>
        {trip.expires_at && <p className="mt-2 text-sm font-medium text-warning">Host responds within <Countdown until={trip.expires_at} /></p>}
        {trip.can_review && <p className="mt-2 text-sm font-semibold underline">Write a review</p>}
      </div>
    </Link>
  );
}
