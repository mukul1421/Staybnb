"use client";

import { useEffect, useState } from "react";
import { parseUtc } from "@/lib/format";
import type { BookingStatus } from "@/lib/types";

const LABELS: Record<BookingStatus, { text: string; tone: string }> = {
  pending: { text: "Pending", tone: "bg-[#fff4e0] text-[#8a5300]" },
  confirmed: { text: "Confirmed", tone: "bg-[#e6f4e7] text-[#006b04]" },
  completed: { text: "Completed", tone: "bg-soft text-ink" },
  declined: { text: "Declined", tone: "bg-[#fdecea] text-error" },
  expired: { text: "Expired", tone: "bg-soft text-muted" },
  cancelled_by_guest: { text: "Cancelled", tone: "bg-soft text-muted" },
  cancelled_by_host: { text: "Cancelled by host", tone: "bg-[#fdecea] text-error" },
};

export function StatusChip({ status }: { status: BookingStatus }) {
  const { text, tone } = LABELS[status];
  return <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{text}</span>;
}

/** "21h 14m" until a request runs out, refreshed every half minute. */
export function Countdown({ until }: { until: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const minutes = Math.max(0, Math.floor((parseUtc(until).getTime() - now) / 60_000));
  return <>{Math.floor(minutes / 60)}h {minutes % 60}m</>;
}
