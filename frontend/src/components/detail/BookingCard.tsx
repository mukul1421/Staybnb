"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RangeCalendar, type DateSelection } from "@/components/calendar/RangeCalendar";
import { ChevronDown, FlagIcon, TagIcon } from "@/components/icons";
import { GuestSteppers } from "@/components/search/GuestSteppers";
import { PriceLines } from "@/components/booking/PriceLines";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Popover } from "@/components/ui/Popover";
import { useAuthGate } from "@/hooks/useAuth";
import { useQuote } from "@/hooks/useListing";
import { useMoney } from "@/hooks/useMoney";
import { api, errorMessage, toQueryString } from "@/lib/api";
import { dateRange, guestSummary, plural, shortDate } from "@/lib/format";
import { stayQuery, type Guests } from "@/lib/search";
import type { Availability, ListingDetailData } from "@/lib/types";
import { useUi } from "@/stores/ui";

export interface BookingState extends DateSelection {
  listing: ListingDetailData;
  availability: Availability | undefined;
  guests: Guests;
  onDates: (dates: DateSelection) => void;
  onGuests: (guests: Guests) => void;
}

function useReserve({ listing, checkin, checkout, guests }: BookingState) {
  const router = useRouter();
  const quote = useQuote(listing.id, checkin, checkout, guests);
  const hasDates = checkin !== null && checkout !== null;
  const price = hasDates ? (quote.data?.price ?? null) : null;
  return {
    price,
    hasDates,
    problem: hasDates ? (quote.data?.error ?? (quote.error ? errorMessage(quote.error) : null)) : null,
    isLoading: hasDates && quote.isFetching,
    reserve: () => router.push(`/book/${listing.id}${toQueryString(stayQuery({ ...guests, checkin, checkout }))}`),
  };
}

export function BookingCard(props: BookingState) {
  const { listing, availability, checkin, checkout, guests, onDates, onGuests } = props;
  const { price, hasDates, problem, isLoading, reserve } = useReserve(props);
  const money = useMoney();
  const [panel, setPanel] = useState<"dates" | "guests" | "price" | null>(null);
  const close = () => setPanel(null);

  return (
    <div>
      <p className="mb-5 flex items-center justify-center gap-3 rounded-xl border border-hair py-4 font-medium shadow-card">
        <TagIcon className="text-rausch" /> Prices include all fees
      </p>
      <div className="rounded-xl border border-line p-6 shadow-card">
        <div className="relative mb-5 text-lg">
          {price ? (
            <>
              <button type="button" onClick={() => setPanel(panel === "price" ? null : "price")} className="text-[22px] font-semibold underline underline-offset-4">{money(price.total_before_taxes)}</button>
              {" "}for {plural(price.nights, "night")}
              {panel === "price" && (
                <Popover onClose={close} className="top-10 right-0 left-0 p-6 text-base">
                  <h3 className="mb-4 text-center font-semibold">Price breakdown</h3>
                  <PriceLines price={price} />
                </Popover>
              )}
            </>
          ) : hasDates && isLoading ? <span className="text-muted">Getting your price…</span> : <span className="font-semibold">Add dates for prices</span>}
        </div>

        <div className="relative rounded-lg border border-[#b0b0b0] text-sm">
          <button type="button" aria-expanded={panel === "dates"} onClick={() => setPanel(panel === "dates" ? null : "dates")} className="grid w-full grid-cols-2 divide-x divide-[#b0b0b0] text-left">
            {([["Check-in", checkin], ["Checkout", checkout]] as const).map(([label, day]) => (
              <span key={label} className="px-3 py-2.5">
                <span className="block text-[10px] font-bold uppercase">{label}</span>
                <span className={day ? "" : "text-muted"}>{day ? shortDate(day) : "Add date"}</span>
              </span>
            ))}
          </button>
          <button type="button" aria-expanded={panel === "guests"} onClick={() => setPanel(panel === "guests" ? null : "guests")} className="flex w-full items-center justify-between border-t border-[#b0b0b0] px-3 py-2.5 text-left">
            <span><span className="block text-[10px] font-bold uppercase">Guests</span>{guestSummary(guests)}</span>
            <ChevronDown width={16} height={16} className={panel === "guests" ? "rotate-180" : ""} />
          </button>
          {panel === "dates" && (
            <Popover onClose={close} className="top-0 -right-6 w-[660px] max-w-[calc(100vw-48px)] p-8 text-base">
              <h3 className="text-xl font-semibold">Select dates</h3>
              <p className="mb-6 text-sm text-muted">Minimum stay: {plural(listing.min_nights, "night")}</p>
              <RangeCalendar checkin={checkin} checkout={checkout} availability={availability} onChange={(dates) => { onDates(dates); if (dates.checkout) close(); }} />
              <div className="mt-6 flex justify-end gap-4">
                <Button look="link" onClick={() => onDates({ checkin: null, checkout: null })}>Clear dates</Button>
                <Button look="dark" className="py-2!" onClick={close}>Close</Button>
              </div>
            </Popover>
          )}
          {panel === "guests" && (
            <Popover onClose={close} className="top-full right-0 left-0 mt-1 rounded-lg! px-4 pb-4 text-base">
              <GuestSteppers guests={guests} onChange={onGuests} maxGuests={listing.max_guests} petsAllowed={listing.pets_allowed} minAdults={1} />
              <p className="text-xs text-muted">This place has a maximum of {plural(listing.max_guests, "guest")}, not including infants.</p>
              <div className="text-right"><Button look="link" onClick={close}>Close</Button></div>
            </Popover>
          )}
        </div>

        {problem && <p role="alert" className="mt-3 text-sm text-error">{problem}</p>}
        <Button className="mt-4 w-full rounded-full!" disabled={Boolean(problem)} onClick={() => (hasDates ? reserve() : setPanel("dates"))}>
          {hasDates ? "Reserve" : "Check availability"}
        </Button>
        {hasDates && <p className="mt-4 text-center text-sm">You won&apos;t be charged yet</p>}
      </div>
      <ReportListing listingId={listing.id} />
    </div>
  );
}

/** The fixed bar phones get instead of the card. */
export function MobileBookingBar(props: BookingState) {
  const { listing, availability, checkin, checkout, onDates } = props;
  const { price, hasDates, problem, reserve } = useReserve(props);
  const money = useMoney();
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-hair bg-surface px-6 py-3 lg:hidden">
      <button type="button" onClick={() => setOpen(true)} className="text-left text-sm">
        <span className="block text-base font-semibold">{price ? <>{money(price.total_before_taxes)} <span className="font-normal">for {plural(price.nights, "night")}</span></> : "Add dates for prices"}</span>
        <span className={problem ? "text-error" : "underline"}>{problem ?? (checkin && checkout ? dateRange(checkin, checkout) : "Choose dates")}</span>
      </button>
      <Button disabled={Boolean(problem)} className="rounded-full!" onClick={() => (hasDates ? reserve() : setOpen(true))}>{hasDates ? "Reserve" : "Check availability"}</Button>
      {open && (
        <Modal title="Select dates" onClose={() => setOpen(false)} footer={<><Button look="link" onClick={() => onDates({ checkin: null, checkout: null })}>Clear dates</Button><Button look="dark" onClick={() => setOpen(false)}>Save</Button></>}>
          <p className="mb-6 text-sm text-muted">Minimum stay: {plural(listing.min_nights, "night")}</p>
          <RangeCalendar months={1} checkin={checkin} checkout={checkout} availability={availability} onChange={onDates} />
        </Modal>
      )}
    </div>
  );
}

const REPORT_REASONS = ["It's inaccurate or incorrect", "It's not a real place to stay", "It's a scam", "It's offensive", "It's something else"];

function ReportListing({ listingId }: { listingId: number }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const gate = useAuthGate();
  const toast = useUi((state) => state.toast);

  const submit = async () => {
    try {
      await api.post(`/listings/${listingId}/report`, { reason });
      setOpen(false);
      toast("Thanks, we've received your report");
    } catch (error) {
      toast(errorMessage(error));
    }
  };
  return (
    <>
      <button type="button" onClick={() => gate(() => setOpen(true))} className="mx-auto mt-6 flex items-center gap-2 text-sm text-muted underline"><FlagIcon width={16} height={16} /> Report this listing</button>
      {open && (
        <Modal title="Report this listing" onClose={() => setOpen(false)} footer={<Button look="dark" className="ml-auto" disabled={!reason} onClick={submit}>Submit</Button>}>
          <fieldset>
            <legend className="mb-4 text-xl font-semibold">Why are you reporting this listing?</legend>
            {REPORT_REASONS.map((text) => (
              <label key={text} className="flex cursor-pointer justify-between border-b border-hair py-5">{text}<input type="radio" name="reason" checked={reason === text} onChange={() => setReason(text)} className="size-5 accent-ink" /></label>
            ))}
          </fieldset>
        </Modal>
      )}
    </>
  );
}
