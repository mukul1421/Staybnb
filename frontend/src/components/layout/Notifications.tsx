"use client";

import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import Link from "next/link";
import { useEffect } from "react";
import { BellIcon } from "@/components/icons";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { api } from "@/lib/api";
import { parseUtc } from "@/lib/format";
import type { AppNotification } from "@/lib/types";

const MESSAGES: Record<string, (listing: string) => string> = {
  booking_pending: (listing) => `A booking request for ${listing} is waiting for an answer.`,
  booking_confirmed: (listing) => `A stay at ${listing} is confirmed.`,
  booking_declined: (listing) => `Your request for ${listing} was declined. You weren't charged.`,
  booking_expired: (listing) => `Your request for ${listing} expired. You weren't charged.`,
  booking_cancelled_by_guest: (listing) => `A guest cancelled their stay at ${listing}.`,
  booking_cancelled_by_host: (listing) => `Your host cancelled your stay at ${listing}. You'll get a full refund.`,
  booking_completed: (listing) => `Your stay at ${listing} is complete. You have 14 days to leave a review.`,
};

export function Notifications() {
  const { data } = useQuery({ queryKey: ["notifications"], queryFn: () => api.get<AppNotification[]>("/notifications"), staleTime: 0 });
  const hasUnread = data?.some((item) => !item.read_at);
  useEffect(() => {
    if (hasUnread) void api.post("/notifications/read");
  }, [hasUnread]);

  return (
    <>
      <h1 className="mb-8 text-[32px] font-semibold">Notifications</h1>
      {!data && <Skeleton className="h-40" />}
      {data?.length === 0 && <EmptyState title="You're all caught up">Booking updates will appear here.</EmptyState>}
      <ul className="max-w-2xl divide-y divide-hair">
        {data?.map((item) => (
          <li key={item.id} className="flex items-center gap-4 py-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-full bg-soft"><BellIcon /></span>
            <div className="flex-1"><p>{MESSAGES[item.type]?.(item.payload.listing ?? "your booking") ?? "There's an update to your booking."}</p><p className="text-sm text-muted">{formatDistanceToNow(parseUtc(item.created_at), { addSuffix: true })}</p></div>
            {!item.read_at && <span role="img" aria-label="Unread" className="size-2 rounded-full bg-rausch" />}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-muted">See <Link href="/trips" className="underline">your trips</Link> for full details.</p>
    </>
  );
}
