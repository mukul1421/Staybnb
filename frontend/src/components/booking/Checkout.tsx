"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { format, parseISO, subDays } from "date-fns";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { RangeCalendar, type DateSelection } from "@/components/calendar/RangeCalendar";
import { ChevronLeft } from "@/components/icons";
import { GuestSteppers } from "@/components/search/GuestSteppers";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { ErrorState, Rating, Skeleton } from "@/components/ui/misc";
import { Modal } from "@/components/ui/Modal";
import { Photo } from "@/components/ui/Photo";
import { useAuthGate, useUser } from "@/hooks/useAuth";
import { useAvailability, useListing, useQuote } from "@/hooks/useListing";
import { api, ApiError, errorMessage, toQueryString } from "@/lib/api";
import { checkCard, groupDigits, groupExpiry, lastFour, type CardErrors, type CardForm } from "@/lib/card";
import { cardHeading, dateRange, firstName, guestSummary, plural, POLICY_TEXT } from "@/lib/format";
import { listingHref, readStay, stayQuery, type Guests } from "@/lib/search";
import type { Booking, ListingDetailData, Price } from "@/lib/types";
import { useUi } from "@/stores/ui";
import { PriceLines } from "./PriceLines";

const EMPTY_CARD: CardForm = { number: "", expiry: "", cvv: "", postcode: "" };

export function Checkout({ listingId }: { listingId: number }) {
  const router = useRouter();
  const client = useQueryClient();
  const gate = useAuthGate();
  const { user } = useUser();
  const toast = useUi((state) => state.toast);
  const stay = readStay(useSearchParams());
  const { adults, children, infants, pets, checkin, checkout } = stay;
  const guests: Guests = { adults: Math.max(1, adults), children, infants, pets };

  const { data: listing, error, refetch } = useListing(listingId);
  const quote = useQuote(listingId, checkin, checkout, guests);
  const [card, setCard] = useState(EMPTY_CARD);
  const [cardErrors, setCardErrors] = useState<CardErrors>({});
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState<"dates" | "guests" | null>(null);

  const book = useMutation({
    mutationFn: () =>
      api.post<Booking>("/bookings", {
        listing_id: listingId, check_in: checkin, check_out: checkout, ...guests,
        card_last4: lastFour(card.number), message,
        expected_total: quote.data?.price?.total, // refused if the price has changed since
      }),
    onSuccess: async (booking) => {
      toast(booking.status === "confirmed"
        ? "Your trip is booked!"
        : `Request sent. ${firstName(booking.host_name)} has 24 hours to respond.`);
      router.replace(`/trips/${booking.confirmation_code}`);
      await client.invalidateQueries();
    },
    onError: async (cause) => {
      // Dates taken or price changed: reload both, so the guest sees what is true now.
      if (cause instanceof ApiError && cause.status === 409) await client.invalidateQueries({ queryKey: ["availability", listingId] });
      await quote.refetch();
    },
  });

  if (error) return <main className="mx-auto max-w-5xl px-6"><ErrorState message={errorMessage(error)} onRetry={() => refetch()} /></main>;
  if (!listing) return <main className="mx-auto max-w-5xl space-y-6 p-6 pt-12"><Skeleton className="h-10 w-1/2" /><Skeleton className="h-96" /></main>;

  const changeTrip = (change: Partial<Guests & DateSelection>) => {
    router.replace(`/book/${listingId}${toQueryString(stayQuery({ ...guests, checkin, checkout, ...change }))}`, { scroll: false });
    setEditing(null);
    book.reset();
  };

  const submit = () => {
    const errors = checkCard(card);
    setCardErrors(errors);
    if (Object.keys(errors).length === 0) gate(() => book.mutate(), "Log in or sign up to book");
  };

  const title = listing.instant_book ? "Confirm and pay" : "Request to book";
  const problem = !checkin ? "Choose your dates to continue." : quote.data?.error ?? (book.error ? errorMessage(book.error) : null);
  const price = checkin ? quote.data?.price : null;

  const cardField = (key: keyof CardForm, label: string, clean: (text: string) => string, props = {}) => (
    <Field label={label} value={card[key]} error={cardErrors[key]} inputMode="numeric" {...props}
      onChange={(event) => { setCard({ ...card, [key]: clean(event.target.value) }); setCardErrors({ ...cardErrors, [key]: undefined }); }} />
  );

  return (
    <main className="mx-auto max-w-[1120px] px-6 pb-24">
      <div className="flex items-center gap-4 py-10">
        <Link href={listingHref(listingId, { ...guests, checkin, checkout })} aria-label="Back to the listing" className="grid size-10 place-items-center rounded-full hover:bg-soft"><ChevronLeft width={18} height={18} /></Link>
        <h1 className="text-[32px] font-semibold">{title}</h1>
      </div>
      <div className="grid gap-x-24 gap-y-10 md:grid-cols-[1fr_400px]">
        <div className="max-md:order-2">
          <Block title="Your trip">
            <TripLine label="Dates" value={checkin && checkout ? dateRange(checkin, checkout) : "Not chosen"} onEdit={() => setEditing("dates")} />
            <TripLine label="Guests" value={guestSummary(guests)} onEdit={() => setEditing("guests")} />
          </Block>
          <Block title="Pay with">
            <p className="mb-4 rounded-lg bg-soft p-4 text-sm">This is a demo, and no money moves. Use test card <strong>4242 4242 4242 4242</strong> with any future expiry, any CVV and any postcode. Never enter a real card.</p>
            <div className="grid grid-cols-2 gap-4">
              {cardField("number", "Card number", groupDigits, { className: "col-span-2", placeholder: "4242 4242 4242 4242", autoComplete: "off" })}
              {cardField("expiry", "Expiry", groupExpiry, { placeholder: "MM/YY", autoComplete: "off" })}
              {cardField("cvv", "CVV", (text) => text.replace(/\D/g, "").slice(0, 4), { placeholder: "123", autoComplete: "off" })}
              {cardField("postcode", "Postcode", (text) => text.slice(0, 10), { className: "col-span-2", inputMode: "text", placeholder: "560001" })}
            </div>
          </Block>
          {!listing.instant_book && (
            <Block title="Message the host">
              <p className="mb-3 text-muted">Share why you&apos;re travelling, who&apos;s coming, and why you love the space.</p>
              <textarea aria-label="Message to the host" rows={4} maxLength={1000} value={message} onChange={(event) => setMessage(event.target.value)} placeholder={`Hi ${firstName(listing.host.name)}! I'll be visiting…`} className="w-full rounded-lg border border-edge p-4" />
            </Block>
          )}
          <Block title="Cancellation policy"><PolicyNote listing={listing} checkin={checkin} /></Block>
          <Block title="Ground rules">
            <p className="mb-2">We ask every guest to remember a few simple things about what makes a great guest.</p>
            <ul className="list-disc space-y-1 pl-5"><li>Follow the house rules</li><li>Treat your host&apos;s home like your own</li><li>Let your host know if your plans change</li></ul>
          </Block>
          <p className="mb-6 text-sm text-muted">
            {listing.instant_book ? "Your booking is confirmed as soon as you pay." : "Your card is only charged if the host accepts within 24 hours. The dates are held for you until then."}
          </p>
          {problem && <p role="alert" className="mb-4 font-medium text-error">{problem}</p>}
          <Button onClick={submit} loading={book.isPending} disabled={!checkin || Boolean(quote.data?.error) || !price || quote.isPlaceholderData}>{user ? title : "Log in to continue"}</Button>
        </div>
        <aside><Summary listing={listing} price={price ?? null} /></aside>
      </div>
      {editing === "dates" && <EditDates listing={listing} dates={{ checkin, checkout }} onClose={() => setEditing(null)} onSave={changeTrip} />}
      {editing === "guests" && <EditGuests listing={listing} guests={guests} onClose={() => setEditing(null)} onSave={changeTrip} />}
    </main>
  );
}

const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mb-8 border-b border-line pb-8"><h2 className="mb-5 text-[22px] font-semibold">{title}</h2>{children}</section>
);

const TripLine = ({ label, value, onEdit }: { label: string; value: string; onEdit: () => void }) => (
  <div className="mb-5 flex justify-between last:mb-0">
    <div><h3 className="font-semibold">{label}</h3><p>{value}</p></div>
    <button type="button" aria-label={`Edit ${label.toLowerCase()}`} onClick={onEdit} className="self-start font-semibold underline">Edit</button>
  </div>
);

function PolicyNote({ listing, checkin }: { listing: ListingDetailData; checkin: string | null }) {
  const policy = POLICY_TEXT[listing.cancellation_policy];
  const deadline = checkin ? subDays(parseISO(checkin), policy.days) : null;
  return (
    <>
      {deadline && deadline > new Date() && <p className="mb-2 font-semibold">Free cancellation before {format(deadline, "d MMMM yyyy")}</p>}
      <ul className="space-y-1">{policy.rules.map((rule) => <li key={rule}>{rule}</li>)}</ul>
    </>
  );
}

function Summary({ listing, price }: { listing: ListingDetailData; price: Price | null }) {
  return (
    <div className="sticky top-8 rounded-xl border border-line p-6">
      <div className="flex gap-4 border-b border-line pb-6">
        <Photo src={listing.photos[0]} alt="" width={130} className="size-28 rounded-lg" />
        <div className="min-w-0 text-sm">
          <h2 className="text-base font-semibold">{listing.title}</h2>
          <p className="mt-1 text-muted">{cardHeading(listing)}</p>
          <p className="mt-1"><Rating value={listing.rating} count={listing.review_count} /></p>
          {listing.is_guest_favorite && <p className="mt-1 font-medium">Guest favourite</p>}
        </div>
      </div>
      <h2 className="my-5 text-[22px] font-semibold">Price details</h2>
      {price ? <PriceLines price={price} withTaxes /> : <p className="text-muted">Choose dates to see the price.</p>}
    </div>
  );
}

interface EditProps<T> {
  listing: ListingDetailData;
  onClose: () => void;
  onSave: (value: T) => void;
}

function EditDates({ listing, dates, onClose, onSave }: EditProps<DateSelection> & { dates: DateSelection }) {
  const [draft, setDraft] = useState(dates);
  const { data: availability } = useAvailability(listing.id);
  return (
    <Modal title="Change dates" onClose={onClose} width="max-w-[760px]" footer={
      <><Button look="link" onClick={() => setDraft({ checkin: null, checkout: null })}>Clear dates</Button><Button look="dark" disabled={!draft.checkout} onClick={() => onSave(draft)}>Save</Button></>
    }>
      <p className="mb-6 text-sm text-muted">Minimum stay: {plural(listing.min_nights, "night")}</p>
      <RangeCalendar {...draft} availability={availability} onChange={setDraft} />
    </Modal>
  );
}

function EditGuests({ listing, guests, onClose, onSave }: EditProps<Guests> & { guests: Guests }) {
  const [draft, setDraft] = useState(guests);
  return (
    <Modal title="Change guests" onClose={onClose} footer={<><Button look="link" onClick={onClose}>Cancel</Button><Button look="dark" onClick={() => onSave(draft)}>Save</Button></>}>
      <p className="text-sm text-muted">This place has a maximum of {plural(listing.max_guests, "guest")}, not including infants.</p>
      <GuestSteppers guests={draft} onChange={setDraft} maxGuests={listing.max_guests} petsAllowed={listing.pets_allowed} minAdults={1} />
    </Modal>
  );
}
