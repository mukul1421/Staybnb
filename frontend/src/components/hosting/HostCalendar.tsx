"use client";

import { useQuery } from "@tanstack/react-query";
import { addDays, addMonths, eachDayOfInterval, endOfMonth, format, getDay, parseISO, startOfMonth } from "date-fns";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { Button, RoundButton } from "@/components/ui/Button";
import { EmptyState, Skeleton } from "@/components/ui/misc";
import { HOST, useHostAction, useHostListings } from "@/hooks/useHosting";
import { useMoney } from "@/hooks/useMoney";
import { api } from "@/lib/api";
import { dateRange, plural, shortDate, toISODate } from "@/lib/format";
import type { CalendarDay } from "@/lib/types";
import { useUi } from "@/stores/ui";
import { MoneyField, Toggle } from "./fields/inputs";
import { listingName } from "./ListingsGrid";

export function HostCalendar() {
  const { data } = useHostListings();
  const listings = data?.filter((listing) => listing.status !== "draft");
  const [pickedId, setPickedId] = useState<number | null>(null);
  const id = pickedId ?? listings?.[0]?.id;
  if (!listings) return <Skeleton className="h-96" />;
  return (
    <>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[32px] font-semibold">Calendar</h1>
        {id !== undefined && (
          <select aria-label="Listing" value={id} onChange={(event) => setPickedId(Number(event.target.value))} className="max-w-full rounded-full border border-line bg-surface px-4 py-3 font-medium">
            {listings.map((listing) => <option key={listing.id} value={listing.id}>{listingName(listing)}</option>)}
          </select>
        )}
      </div>
      {id === undefined ? <EmptyState title="No calendar yet">Publish a listing to manage its dates and prices.</EmptyState> : <MonthView key={id} listingId={id} />}
    </>
  );
}

interface Span {
  from: string;
  to: string;
}

function MonthView({ listingId }: { listingId: number }) {
  const money = useMoney();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [span, setSpan] = useState<Span | null>(null);
  const [dragging, setDragging] = useState(false);
  const start = toISODate(month);
  const end = toISODate(addMonths(month, 1));
  const { data } = useQuery({
    queryKey: [...HOST, "calendar", listingId, start],
    queryFn: () => api.get<CalendarDay[]>(`/host/listings/${listingId}/calendar`, { start, end }),
  });
  const byDay = new Map(data?.map((day) => [day.day, day]));
  const today = toISODate(new Date());
  // Dragging backwards swaps the ends.
  const [first, last] = span ? [span.from, span.to].sort() : ["", ""];

  const changeMonth = (step: number) => {
    setMonth(addMonths(month, step));
    setSpan(null);
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-[22px] font-semibold">{format(month, "MMMM yyyy")}</h2>
          <div className="flex gap-2">
            <RoundButton aria-label="Previous month" disabled={start <= today} onClick={() => changeMonth(-1)} className="border border-line"><ChevronLeft /></RoundButton>
            <RoundButton aria-label="Next month" onClick={() => changeMonth(1)} className="border border-line"><ChevronRight /></RoundButton>
          </div>
        </div>
        <div className="grid grid-cols-7 text-center text-xs text-muted">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((name) => <span key={name} className="pb-2">{name}</span>)}</div>
        <div className="grid grid-cols-7 gap-1 select-none" onPointerUp={() => setDragging(false)} onPointerLeave={() => setDragging(false)}>
          {eachDayOfInterval({ start: month, end: endOfMonth(month) }).map((date, n) => {
            const iso = toISODate(date);
            const day = byDay.get(iso);
            const isPast = iso < today;
            const selected = iso >= first && iso <= last;
            const tone = selected ? "border-ink bg-ink text-surface" : day?.booking_code ? "border-transparent bg-[#ffe9ee] text-[#222]" : day?.is_blocked ? "border-line bg-hair text-muted" : "border-line hover:border-ink";
            return (
              <button key={iso} type="button" disabled={isPast} aria-pressed={selected}
                aria-label={[shortDate(iso), day?.guest_name ? `booked by ${day.guest_name}` : day?.is_blocked ? "blocked" : day && money(day.price)].filter(Boolean).join(", ")}
                style={n === 0 ? { gridColumnStart: getDay(date) + 1 } : undefined}
                onPointerDown={() => { setSpan({ from: iso, to: iso }); setDragging(true); }}
                onPointerEnter={() => dragging && setSpan((current) => current && { ...current, to: iso })}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSpan(span && event.shiftKey ? { ...span, to: iso } : { from: iso, to: iso }); } }}
                className={`flex aspect-square min-w-0 flex-col justify-between rounded-lg border p-2 text-left text-sm max-sm:p-1 transition-colors disabled:opacity-35 ${tone}`}>
                <span className={`font-semibold ${day?.is_blocked && !day.booking_code ? "line-through" : ""}`}>{format(date, "d")}</span>
                <span className="truncate text-xs max-sm:text-[10px] max-sm:tracking-tighter">{day?.guest_name?.split(" ")[0] ?? (day?.is_blocked ? "Blocked" : day && money(day.price))}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex gap-5 text-sm text-muted"><Key tone="bg-[#ffe9ee]">Booked</Key><Key tone="bg-hair border border-line">Blocked</Key></div>
      </section>
      <aside>
        {span && data ? <EditDays key={`${first}-${last}`} listingId={listingId} first={first} last={last} days={data.filter(({ day }) => day >= first && day <= last)} onDone={() => setSpan(null)} /> : <p className="rounded-2xl border border-line p-6 text-muted">Click a date, or drag across several, to change the price or block them.</p>}
      </aside>
    </div>
  );
}

const Key = ({ tone, children }: { tone: string; children: string }) => <span className="flex items-center gap-2"><span className={`size-4 rounded ${tone}`} />{children}</span>;

interface EditDaysProps {
  listingId: number;
  first: string;
  last: string;
  days: CalendarDay[];
  onDone: () => void;
}

function EditDays({ listingId, first, last, days, onDone }: EditDaysProps) {
  const toast = useUi((state) => state.toast);
  const booked = days.filter((day) => day.booking_code);
  const [open, setOpen] = useState(!days.some((day) => day.is_blocked));
  const [price, setPrice] = useState(days[0]?.price ?? 0);
  const end = toISODate(addDays(parseISO(last), 1));
  const edit = (body: { is_blocked: boolean; price: number | null }) => api.put(`/host/listings/${listingId}/calendar`, { start: first, end, ...body });
  const done = (message: string) => () => { toast(message); onDone(); };
  const save = useHostAction(() => edit({ is_blocked: !open, price: open ? price : null }), done("Calendar updated"));
  const reset = useHostAction(() => edit({ is_blocked: false, price: null }), done("Back to your normal price"));

  return (
    <div className="sticky top-28 rounded-2xl border border-line p-6">
      <h3 className="text-lg font-semibold">{first === last ? shortDate(first) : dateRange(first, last)}</h3>
      <p className="mb-2 text-sm text-muted">{plural(days.length, "night")}</p>
      {booked.length > 0 ? (
        <p>{[...new Set(booked.map((day) => day.guest_name))].join(" and ")} {booked.length === days.length ? "booked these nights" : "booked some of these nights"}. Find the reservation under Today.</p>
      ) : (
        <>
          <Toggle label={open ? "Available" : "Blocked"} checked={open} onChange={setOpen} />
          {open && <MoneyField label="Price per night" value={price} onChange={setPrice} />}
          <div className="mt-6 flex items-center justify-between">
            <Button look="link" className="text-sm" onClick={() => reset.mutate()}>Use normal price</Button>
            <Button look="dark" disabled={open && !price} loading={save.isPending} onClick={() => save.mutate()}>Save</Button>
          </div>
        </>
      )}
    </div>
  );
}
