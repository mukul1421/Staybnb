"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentType } from "react";
import { LogoMark } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { ErrorState, Skeleton } from "@/components/ui/misc";
import { Photo } from "@/components/ui/Photo";
import { useHostListing, useListingForm, type FieldsProps, type ListingValues } from "@/hooks/useHosting";
import { useMoney } from "@/hooks/useMoney";
import { api, errorMessage } from "@/lib/api";
import { placeHeading, plural } from "@/lib/format";
import type { HostListing } from "@/lib/types";
import { useUi } from "@/stores/ui";
import {
  AmenityFields, AvailabilityFields, BasicsFields, BookingFields, CategoryFields, DiscountFields, LocationFields,
  PhotoFields, PriceFields, PrivacyFields, RulesFields, TextFields, TypeFields,
} from "./fields";
import { MIN_PHOTOS } from "./fields/PhotoFields";

interface Step {
  title: string;
  hint?: string;
  Fields: ComponentType<FieldsProps>;
  /** What still has to be filled in. Next stays disabled until this is null. */
  missing?: (values: ListingValues) => string | null;
}

function missingLocation({ address, city, country, lat, lng }: ListingValues): string | null {
  if (!address.trim() || !city.trim() || !country.trim()) return "Add the address, city and country";
  return lat || lng ? null : "Place the pin on the map";
}

function missingPhotos({ photos }: ListingValues): string | null {
  return photos.length < MIN_PHOTOS ? `Add ${plural(MIN_PHOTOS - photos.length, "more photo")}` : null;
}

function missingText({ title, description }: ListingValues): string | null {
  if (!title.trim()) return "Add a title";
  return description.trim() ? null : "Add a description";
}

const missingPrice = ({ base_price }: ListingValues) => (base_price > 0 ? null : "Set a nightly price");

const STAGES: Step[][] = [
  [
    { title: "Which of these best describes your place?", Fields: TypeFields },
    { title: "What type of place will guests have?", Fields: PrivacyFields },
    { title: "Where's your place located?", Fields: LocationFields, missing: missingLocation },
    { title: "Share some basics about your place", hint: "You can change these later.", Fields: BasicsFields },
  ],
  [
    { title: "Tell guests what your place has to offer", Fields: AmenityFields },
    { title: "Add some photos of your place", Fields: PhotoFields, missing: missingPhotos },
    { title: "Give your place a title and description", Fields: TextFields, missing: missingText },
    { title: "Which categories fit your place?", hint: "Guests browse by category. Pick any that apply.", Fields: CategoryFields },
  ],
  [
    { title: "Pick your booking settings", Fields: BookingFields },
    { title: "Set your price", hint: "You can change it at any time.", Fields: PriceFields, missing: missingPrice },
    { title: "Add discounts", hint: "Help your place stand out and get booked faster.", Fields: DiscountFields },
    { title: "Set your dates and times", Fields: AvailabilityFields },
    { title: "Share the rules and safety details", Fields: RulesFields },
    { title: "Review your listing", hint: "Here's a summary. Happy with it? Publish.", Fields: Preview },
  ],
];
const STEPS = STAGES.flat();

/** A returning host lands on the first unfinished step. */
function resumeAt(values: ListingValues): number {
  if (!values.city) return 0;
  const unfinished = STEPS.findIndex((step) => step.missing?.(values));
  return unfinished === -1 ? STEPS.length - 1 : unfinished;
}

export function CreateWizard({ id }: { id: number }) {
  const { data, error, refetch } = useHostListing(id);
  if (error && !data) return <main className="p-10"><ErrorState message={errorMessage(error)} onRetry={() => refetch()} /></main>;
  if (!data) return <main className="mx-auto max-w-2xl p-10"><Skeleton className="h-96" /></main>;
  return <Wizard listing={data} />;
}

function Wizard({ listing }: { listing: HostListing }) {
  const router = useRouter();
  const toast = useUi((state) => state.toast);
  const { values, change, isDirty, save } = useListingForm(listing);
  const [index, setIndex] = useState(() => resumeAt(values));
  const [publishing, setPublishing] = useState(false);
  const { title, hint, Fields, missing } = STEPS[index];
  const problem = missing?.(values) ?? null;

  /** Every move saves first, so closing the tab never loses a finished step. */
  const saveThen = async (action: () => void) => {
    try {
      if (isDirty) await save.mutateAsync();
      action();
    } catch {
      // useListingForm already showed the error.
    }
  };
  const next = () => saveThen(() => {
    setIndex(index + 1);
    window.scrollTo(0, 0);
  });
  const publish = () => saveThen(async () => {
    setPublishing(true);
    try {
      await api.post(`/host/listings/${listing.id}/publish`);
      router.push(`/hosting/listings/${listing.id}`);
      toast("Your listing is live!");
    } catch (error) {
      toast(errorMessage(error));
      setPublishing(false);
    }
  });

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-20 items-center justify-between px-6 lg:px-12">
        <Link href="/hosting/listings" aria-label="Your listings" className="text-rausch"><LogoMark /></Link>
        <Button look="outline" className="rounded-full! py-2! text-sm" onClick={() => saveThen(() => router.push("/hosting/listings"))}>
          Save & exit
        </Button>
      </header>
      <main className="mx-auto w-full max-w-[680px] flex-1 px-6 pt-8 pb-36">
        <div key={index} className="animate-fade">
          <h1 className="text-[32px] leading-tight font-semibold">{title}</h1>
          <p className="mt-2 mb-8 text-lg text-muted">{hint}</p>
          <Fields values={values} change={change} />
        </div>
      </main>
      <footer className="fixed inset-x-0 bottom-0 z-20 bg-surface">
        <Progress index={index} />
        <div className="flex items-center justify-between gap-4 px-6 py-4 lg:px-12">
          <Button look="link" disabled={index === 0} onClick={() => setIndex(index - 1)}>Back</Button>
          <span className="ml-auto text-sm text-muted">{problem}</span>
          {index === STEPS.length - 1 ? (
            <Button loading={publishing || save.isPending} onClick={publish}>Publish listing</Button>
          ) : (
            <Button look="dark" disabled={Boolean(problem)} loading={save.isPending} onClick={next}>Next</Button>
          )}
        </div>
      </footer>
    </div>
  );
}

/** One bar per stage. */
function Progress({ index }: { index: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Listing progress"
      aria-valuemin={0}
      aria-valuemax={STEPS.length}
      aria-valuenow={index + 1}
      className="flex gap-2"
    >
      {STAGES.map((stage, n) => {
        const stepsBefore = STAGES.slice(0, n).flat().length;
        const done = Math.min(1, Math.max(0, (index + 1 - stepsBefore) / stage.length));
        return (
          <span key={stage[0].title} className="h-1.5 flex-1 bg-hair">
            <span className="block h-full bg-ink transition-[width]" style={{ width: `${done * 100}%` }} />
          </span>
        );
      })}
    </div>
  );
}

function Preview({ values }: FieldsProps) {
  const money = useMoney();
  const facts = [
    plural(values.max_guests, "guest"),
    plural(values.bedrooms, "bedroom"),
    plural(values.beds, "bed"),
    plural(values.amenity_ids.length, "amenity", "amenities"),
  ];
  return (
    <div className="overflow-hidden rounded-2xl border border-hair shadow-card">
      {values.photos[0] && <Photo src={values.photos[0]} alt="" width={680} className="aspect-[16/9] w-full" />}
      <div className="space-y-2 p-6">
        <h2 className="text-xl font-semibold">{values.title}</h2>
        <p>{placeHeading(values.privacy_type, values.property_type)} in {values.city}, {values.country}</p>
        <p className="text-muted">{facts.join(" · ")}</p>
        <p><strong>{money(values.base_price)}</strong> a night · {values.instant_book ? "Instant Book" : "You approve each request"}</p>
        <p className="line-clamp-4 whitespace-pre-line">{values.description}</p>
      </div>
    </div>
  );
}
