"use client";

import { addDays, addMonths, differenceInCalendarMonths, format, getDay, getDaysInMonth, parseISO, startOfMonth } from "date-fns";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "@/components/icons";
import { RoundButton } from "@/components/ui/Button";
import { nightsBetween, toISODate } from "@/lib/format";
import type { Availability } from "@/lib/types";

export interface DateSelection {
  checkin: string | null;
  checkout: string | null;
}

interface RangeCalendarProps extends DateSelection {
  onChange: (selection: DateSelection) => void;
  /** Without this any future date can be picked, as in the search bar. */
  availability?: Availability;
  months?: 1 | 2;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

/** Dates are compared as YYYY-MM-DD strings, which sort correctly and have no time zone. */
export function RangeCalendar({ checkin, checkout, onChange, availability, months = 2 }: RangeCalendarProps) {
  const first = availability?.first_date ?? toISODate(new Date());
  const last = availability?.last_date ?? toISODate(addMonths(new Date(), 18));
  const firstMonth = startOfMonth(parseISO(first));
  const [offset, setOffset] = useState(() =>
    checkin ? Math.max(0, differenceInCalendarMonths(parseISO(checkin), firstMonth)) : 0,
  );
  const [hovered, setHovered] = useState<string | null>(null);
  const lastOffset = differenceInCalendarMonths(parseISO(last), firstMonth);

  const busy = availability?.busy ?? [];
  const isBusyNight = (day: string) => busy.some((range) => range.start <= day && day < range.end);
  const choosingCheckout = checkin !== null && checkout === null;
  // The stay has to end on or before the first busy night after check-in.
  const nextBusy = checkin
    ? busy.map((range) => range.start).filter((start) => start > checkin).sort()[0]
    : undefined;

  const canCheckOut = (day: string) => {
    if (!checkin || day <= checkin || day > last || (nextBusy && day > nextBusy)) return false;
    const nights = nightsBetween(checkin, day);
    return !availability || (nights >= availability.min_nights && nights <= availability.max_nights);
  };
  const canCheckIn = (day: string) => day >= first && day < last && !isBusyNight(day);

  const pick = (day: string) => {
    if (choosingCheckout && canCheckOut(day)) onChange({ checkin, checkout: day });
    else if (canCheckIn(day)) onChange({ checkin: day, checkout: null });
  };

  const rangeEnd = checkout ?? (choosingCheckout && hovered && canCheckOut(hovered) ? hovered : null);

  const renderDay = (day: string) => {
    const isEnd = day === checkin || day === checkout;
    const inRange = Boolean(checkin && rangeEnd && day >= checkin && day <= rangeEnd);
    const enabled = canCheckIn(day) || (choosingCheckout && canCheckOut(day));
    const tooShort = choosingCheckout && day > checkin && !canCheckOut(day) && enabled;
    const band = inRange
      ? day === checkin ? "bg-gradient-to-r from-transparent from-50% to-soft to-50%"
        : day === rangeEnd ? "bg-gradient-to-l from-transparent from-50% to-soft to-50%" : "bg-soft"
      : "";
    return (
      <div key={day} className={band}>
        <button
          type="button"
          disabled={!enabled}
          onClick={() => pick(day)}
          onMouseEnter={() => setHovered(day)}
          onFocus={() => setHovered(day)}
          aria-label={`${format(parseISO(day), "EEEE, d MMMM yyyy")}${enabled ? "" : ", unavailable"}`}
          aria-pressed={isEnd}
          title={tooShort && availability ? `${availability.min_nights}-night minimum` : undefined}
          className={`mx-auto grid aspect-square w-full max-w-12 place-items-center rounded-full border border-transparent text-sm font-medium transition-colors ${
            isEnd ? "bg-ink text-surface" : enabled ? "hover:border-ink" : "text-[#b0b0b0] line-through"
          } ${tooShort ? "text-muted" : ""}`}
        >
          {Number(day.slice(8))}
        </button>
      </div>
    );
  };

  return (
    <div className="relative" onMouseLeave={() => setHovered(null)}>
      <RoundButton aria-label="Previous month" disabled={offset === 0} onClick={() => setOffset(offset - 1)} className="absolute top-0 left-0 hover:bg-soft">
        <ChevronLeft />
      </RoundButton>
      <RoundButton aria-label="Next month" disabled={offset + months > lastOffset} onClick={() => setOffset(offset + 1)} className="absolute top-0 right-0 hover:bg-soft">
        <ChevronRight />
      </RoundButton>
      <div className="flex gap-10">
        {Array.from({ length: months }, (_, index) => {
          const month = addMonths(firstMonth, offset + index);
          return (
            <div key={month.toISOString()} className={`min-w-0 flex-1 ${index > 0 ? "max-md:hidden" : ""}`}>
              <h3 className="mb-5 text-center font-semibold">{format(month, "MMMM yyyy")}</h3>
              <div className="grid grid-cols-7 gap-y-0.5">
                {WEEKDAYS.map((name, column) => (
                  <div key={column} aria-hidden="true" className="pb-2 text-center text-xs font-semibold text-muted">{name}</div>
                ))}
                {Array.from({ length: getDay(month) }, (_, blank) => <div key={`blank-${blank}`} />)}
                {Array.from({ length: getDaysInMonth(month) }, (_, n) => renderDay(toISODate(addDays(month, n))))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
