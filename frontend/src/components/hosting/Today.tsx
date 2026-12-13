"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Countdown, StatusChip } from "@/components/trips/status";
import { GuestReviewsModal } from "@/components/reviews/GuestReviews";
import { Button } from "@/components/ui/Button";
import { Avatar, EmptyState, ErrorState, Skeleton } from "@/components/ui/misc";
import { useUser } from "@/hooks/useAuth";
import { HOST, useHostAction, useHostToday } from "@/hooks/useHosting";
import { useOpenBookingThread } from "@/hooks/useMessages";
import { useMoney } from "@/hooks/useMoney";
import { api, errorMessage } from "@/lib/api";
import { dateRange, firstName, guestSummary } from "@/lib/format";
import type { Booking, HostToday } from "@/lib/types";
import { useUi } from "@/stores/ui";
import { GuestReviewModal, ReasonModal } from "./ReservationModals";

type Group = keyof HostToday;

const GROUPS: [Group, string][] = [
  ["pending", "Requests"],
  ["checking_out", "Checking out"],
  ["hosting", "Currently hosting"],
  ["arriving_soon", "Arriving soon"],
  ["upcoming", "Upcoming"],
];

export function Today() {
  const { user } = useUser();
  const { data, error, refetch } = useHostToday();
  const [picked, setPicked] = useState<Group | "all" | null>(null);
  const all = useQuery({
    queryKey: [...HOST, "bookings"],
    queryFn: () => api.get<Booking[]>("/host/bookings"),
    enabled: picked === "all",
    staleTime: 0,
  });

  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;

  // Open on the first group that has something in it.
  const firstBusy = GROUPS.find(([key]) => data?.[key].length)?.[0];
  const current = picked ?? firstBusy ?? "pending";
  const bookings = current === "all" ? all.data : data?.[current];

  const tab = (key: Group | "all", label: string) => (
    <button
      key={key}
      type="button"
      role="tab"
      aria-selected={current === key}
      onClick={() => setPicked(key)}
      className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium ${current === key ? "border-ink bg-ink text-surface" : "border-line hover:border-ink"}`}
    >
      {label}
    </button>
  );

  return (
    <>
      <h1 className="mb-8 text-[32px] font-semibold">Welcome back, {firstName(user?.name ?? "")}</h1>
      <h2 className="mb-4 text-[22px] font-semibold">Your reservations</h2>
      <div role="tablist" aria-label="Reservations" className="mb-8 flex gap-2 overflow-x-auto no-scrollbar">
        {GROUPS.map(([key, label]) => tab(key, data ? `${label} (${data[key].length})` : label))}
        {tab("all", "All reservations")}
      </div>
      {!bookings && <Skeleton className="h-64" />}
      {bookings?.length === 0 && (
        <EmptyState title="Nothing here right now">Reservations will show up here as guests book your places.</EmptyState>
      )}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {bookings?.map((booking) => <ReservationCard key={booking.id} booking={booking} />)}
      </div>
    </>
  );
}

function ReservationCard({ booking }: { booking: Booking }) {
  const money = useMoney();
  const toast = useUi((state) => state.toast);
  const [dialog, setDialog] = useState<"decline" | "cancel" | "review" | "about" | null>(null);
  const close = () => setDialog(null);
  const guest = firstName(booking.guest_name);
  const url = `/host/bookings/${booking.confirmation_code}`;
  const openThread = useOpenBookingThread(booking.confirmation_code, "host");
  const accept = useHostAction(
    () => api.post(`${url}/accept`),
    () => toast(`Booking confirmed. ${guest} has been notified.`),
  );

  return (
    <article className="flex flex-col rounded-2xl border border-line p-5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Avatar name={booking.guest_name} src={booking.guest_avatar} />
          <div>
            <h3 className="font-semibold">{booking.guest_name}</h3>
            <p className="text-sm text-muted">{guestSummary(booking)}</p>
          </div>
        </div>
        <StatusChip status={booking.status} />
      </div>
      <p className="mt-4 font-medium">{dateRange(booking.check_in, booking.check_out)}</p>
      <p className="truncate text-sm text-muted">{booking.listing_title}</p>
      {booking.host_payout !== null && <p className="mt-1 text-sm">Payout {money(booking.host_payout)}</p>}
      {booking.guest_message && <p className="mt-3 rounded-lg bg-soft p-3 text-sm">“{booking.guest_message}”</p>}
      {booking.expires_at && (
        <p className="mt-3 text-sm font-medium text-warning">Respond within <Countdown until={booking.expires_at} /></p>
      )}

      <div className="mt-auto flex gap-3 pt-4">
        {booking.status === "pending" && (
          <>
            <Button look="dark" className="flex-1" loading={accept.isPending} onClick={() => accept.mutate()}>Accept</Button>
            <Button look="soft" className="flex-1" disabled={accept.isPending} onClick={() => setDialog("decline")}>Decline</Button>
          </>
        )}
        {booking.status === "confirmed" && (
          <Button look="link" className="text-sm" onClick={() => setDialog("cancel")}>Cancel reservation</Button>
        )}
        {booking.can_review && (
          <Button look="soft" className="w-full" onClick={() => setDialog("review")}>Review {guest}</Button>
        )}
      </div>

      <div className="mt-3 flex gap-5">
        <Button look="link" className="text-sm" loading={openThread.isPending} onClick={() => openThread.mutate()}>Message {guest}</Button>
        <Button look="link" className="text-sm" onClick={() => setDialog("about")}>See reviews</Button>
      </div>

      {(dialog === "decline" || dialog === "cancel") && <ReasonModal url={url} guest={guest} kind={dialog} onClose={close} />}
      {dialog === "about" && <GuestReviewsModal guest={guest} url={`${url}/guest-reviews`} onClose={close} />}
      {dialog === "review" && <GuestReviewModal url={url} guest={guest} onClose={close} />}
    </article>
  );
}
