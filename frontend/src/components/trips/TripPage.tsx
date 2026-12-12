"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { PriceLines } from "@/components/booking/PriceLines";
import { ChevronLeft } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Avatar, ErrorState, Skeleton } from "@/components/ui/misc";
import { ConfirmModal } from "@/components/ui/Modal";
import { Photo } from "@/components/ui/Photo";
import { useMoney } from "@/hooks/useMoney";
import { useOpenBookingThread } from "@/hooks/useMessages";
import { api, errorMessage } from "@/lib/api";
import { clockTime, firstName, guestSummary, longDate, parseUtc, POLICY_TEXT } from "@/lib/format";
import type { Booking, CancelPreview } from "@/lib/types";
import { useUi } from "@/stores/ui";
import { ReviewModal } from "./ReviewModal";
import { Countdown, StatusChip } from "./status";

export function TripPage({ code }: { code: string }) {
  const { data: trip, error, refetch } = useQuery({
    queryKey: ["trip", code],
    queryFn: () => api.get<Booking>(`/bookings/${code}`),
    staleTime: 0,
  });
  const [dialog, setDialog] = useState<"cancel" | "review" | null>(null);
  const money = useMoney();
  const openThread = useOpenBookingThread(code, "guest");

  if (error) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (!trip) return <div className="space-y-6"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-80" /></div>;

  const host = firstName(trip.host_name);
  const headlines: Record<Booking["status"], string> = {
    confirmed: `You're going to ${trip.city}!`,
    pending: "Your request was sent",
    completed: `Your stay in ${trip.city}`,
    declined: `${host} couldn't host this stay`,
    expired: "This request expired",
    cancelled_by_guest: "You cancelled this reservation",
    cancelled_by_host: `${host} cancelled this reservation`,
  };
  const wasNotCharged = trip.status === "declined" || trip.status === "expired" || (trip.status === "cancelled_by_guest" && trip.refund_amount === 0 && !trip.instant);

  return (
    <div className="grid gap-12 lg:grid-cols-[1fr_400px]">
      <div>
        <Link href="/trips" className="mb-4 inline-flex items-center gap-1 text-sm font-medium underline print:hidden"><ChevronLeft width={14} height={14} /> All trips</Link>
        <div className="mb-6 space-y-3">
          <StatusChip status={trip.status} />
          <h1 className="text-[32px] leading-tight font-semibold">{headlines[trip.status]}</h1>
          {trip.expires_at && <p className="text-muted">{host} has <Countdown until={trip.expires_at} /> left to respond. You won&apos;t be charged unless they accept.</p>}
          {trip.refund_amount > 0 && <p className="text-muted">{money(trip.refund_amount)} refunded to your card ending {trip.card_last4}.</p>}
          {wasNotCharged && <p className="text-muted">You weren&apos;t charged.</p>}
          {trip.can_review && <Button look="dark" onClick={() => setDialog("review")}>Write a review</Button>}
        </div>
        {trip.listing_photo && <Link href={`/rooms/${trip.listing_id}`} className="print:hidden"><Photo src={trip.listing_photo} alt={trip.listing_title} width={700} className="aspect-[16/9] w-full rounded-2xl" /></Link>}
        <h2 className="mt-6 text-[22px] font-semibold"><Link href={`/rooms/${trip.listing_id}`} className="hover:underline">{trip.listing_title}</Link></h2>

        <div className="mt-4 grid grid-cols-2 divide-x divide-line border-y border-line py-6">
          <Detail label="Check-in">{longDate(trip.check_in)}<br />After {clockTime(trip.check_in_time)}</Detail>
          <div className="pl-6"><Detail label="Checkout">{longDate(trip.check_out)}<br />Before {clockTime(trip.check_out_time)}</Detail></div>
        </div>
        <div className="divide-y divide-line [&>*]:py-5">
          <Detail label="Who's coming">{guestSummary(trip)}</Detail>
          <Detail label="Confirmation code"><span className="font-mono">{trip.confirmation_code}</span></Detail>
          <Detail label="Address">{trip.address ? `${trip.address}, ${trip.city}, ${trip.country}` : "Shown once your booking is confirmed"}</Detail>
          <div className="flex items-center justify-between"><Detail label="Your host">{trip.host_name}</Detail><Avatar name={trip.host_name} src={trip.host_avatar} /></div>
          <Detail label="House rules">{trip.house_rules.join(" · ") || "No extra rules"}</Detail>
          <Detail label="Cancellation policy">
            {trip.status === "confirmed" && parseUtc(trip.free_cancellation_until) > new Date() && <>Free cancellation before {format(parseUtc(trip.free_cancellation_until), "d MMMM, h:mm aaa")} (your time).<br /></>}
            {POLICY_TEXT[trip.cancellation_policy].rules.join(" ")}
          </Detail>
        </div>
      </div>

      <aside>
        <div className="sticky top-28 rounded-2xl border border-line p-6">
          <h2 className="mb-5 text-[22px] font-semibold">Price details</h2>
          <PriceLines price={trip.price} withTaxes />
          <p className="mt-4 text-sm text-muted">Card ending {trip.card_last4}</p>
          <div className="mt-6 flex flex-col gap-3 print:hidden">
            <Button look="dark" loading={openThread.isPending} onClick={() => openThread.mutate()}>Message host</Button>
            <Button look="outline" onClick={() => window.print()}>Get receipt</Button>
            {trip.can_cancel && <Button look="soft" onClick={() => setDialog("cancel")}>{trip.status === "pending" ? "Withdraw request" : "Cancel reservation"}</Button>}
          </div>
        </div>
      </aside>
      {dialog === "cancel" && <CancelModal trip={trip} onClose={() => setDialog(null)} />}
      {dialog === "review" && <ReviewModal trip={trip} onClose={() => setDialog(null)} />}
    </div>
  );
}

const Detail = ({ label, children }: { label: string; children: ReactNode }) => (
  <div><h3 className="font-semibold">{label}</h3><div className="text-muted">{children}</div></div>
);

/** Shows the exact refund from the server before anything is cancelled. */
function CancelModal({ trip, onClose }: { trip: Booking; onClose: () => void }) {
  const client = useQueryClient();
  const toast = useUi((state) => state.toast);
  const money = useMoney();
  const isRequest = trip.status === "pending";
  const { data: preview } = useQuery({
    queryKey: ["cancel-preview", trip.confirmation_code],
    queryFn: () => api.get<CancelPreview>(`/bookings/${trip.confirmation_code}/cancel-preview`),
    staleTime: 0,
  });
  const cancel = useMutation({
    mutationFn: () => api.post<Booking>(`/bookings/${trip.confirmation_code}/cancel`),
    onSuccess: async () => {
      toast(isRequest ? "Request withdrawn" : "Reservation cancelled");
      onClose();
      await client.invalidateQueries();
    },
    onError: (error) => toast(errorMessage(error)),
  });
  return (
    <ConfirmModal title={isRequest ? "Withdraw this request?" : "Cancel this reservation?"} onClose={onClose}
      confirm={<Button look="dark" disabled={!preview} loading={cancel.isPending} onClick={() => cancel.mutate()}>{isRequest ? "Withdraw request" : "Cancel reservation"}</Button>}>
      {isRequest ? <p>Your card hasn&apos;t been charged, and the hold will be released.</p> : !preview ? <Skeleton className="h-24" /> : (
        <dl className="space-y-3">
          <div className="flex justify-between"><dt>You paid</dt><dd>{money(preview.paid)}</dd></div>
          <div className="flex justify-between"><dt>Not refundable</dt><dd>{money(preview.paid - preview.refund)}</dd></div>
          <div className="flex justify-between border-t border-line pt-3 text-lg font-semibold"><dt>Your refund</dt><dd>{money(preview.refund)}</dd></div>
          <p className="text-sm text-muted">{preview.is_full ? "You're getting a full refund." : `Based on the host's ${POLICY_TEXT[trip.cancellation_policy].name.toLowerCase()} policy.`}</p>
        </dl>
      )}
    </ConfirmModal>
  );
}
