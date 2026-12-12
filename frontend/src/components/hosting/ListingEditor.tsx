"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ComponentType } from "react";
import { ChevronLeft } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { ErrorState, Skeleton } from "@/components/ui/misc";
import { ConfirmModal } from "@/components/ui/Modal";
import { useHostAction, useHostListing, useListingForm, type FieldsProps } from "@/hooks/useHosting";
import { api, errorMessage } from "@/lib/api";
import type { HostListing } from "@/lib/types";
import { useUi } from "@/stores/ui";
import {
  AmenityFields, AvailabilityFields, BasicsFields, BookingFields, CategoryFields, DiscountFields, LocationFields,
  PhotoFields, PriceFields, PrivacyFields, RulesFields, TextFields, TypeFields,
} from "./fields";
import { DeleteListing, listingName, ListingStatus } from "./ListingsGrid";

/** The same field groups as the create wizard, arranged as a menu. */
const SECTIONS: { label: string; groups: ComponentType<FieldsProps>[] }[] = [
  { label: "Photos", groups: [PhotoFields] },
  { label: "Title and description", groups: [TextFields] },
  { label: "Property type", groups: [TypeFields, PrivacyFields] },
  { label: "Guests and rooms", groups: [BasicsFields] },
  { label: "Location", groups: [LocationFields] },
  { label: "Amenities", groups: [AmenityFields] },
  { label: "Categories", groups: [CategoryFields] },
  { label: "Pricing", groups: [PriceFields, DiscountFields] },
  { label: "Dates and times", groups: [AvailabilityFields] },
  { label: "Booking and cancellation", groups: [BookingFields] },
  { label: "Rules and safety", groups: [RulesFields] },
];

export function ListingEditor({ id }: { id: number }) {
  const { data, error, refetch } = useHostListing(id);
  if (error && !data) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-96" />;
  return <Editor listing={data} />;
}

function Editor({ listing }: { listing: HostListing }) {
  const toast = useUi((state) => state.toast);
  const [index, setIndex] = useState(0);
  const { values, change, isDirty, save } = useListingForm(listing);
  const { label, groups } = SECTIONS[index];

  return (
    <>
      <Toolbar listing={listing} />
      <div className="grid gap-10 md:grid-cols-[260px_1fr]">
        <nav aria-label="Listing details" className="flex gap-2 overflow-x-auto no-scrollbar md:flex-col">
          {SECTIONS.map((section, n) => (
            <button
              key={section.label}
              type="button"
              aria-current={index === n}
              onClick={() => setIndex(n)}
              className={`shrink-0 rounded-xl px-4 py-3 text-left font-medium hover:bg-soft ${index === n ? "bg-soft" : "text-muted"}`}
            >
              {section.label}
            </button>
          ))}
        </nav>
        <section className="max-w-2xl min-w-0">
          <h2 className="mb-6 text-[22px] font-semibold">{label}</h2>
          <div className="space-y-10">
            {groups.map((Fields, n) => <Fields key={`${label}-${n}`} values={values} change={change} />)}
          </div>
          <div className="sticky bottom-0 mt-8 flex items-center justify-end gap-5 border-t border-hair bg-surface py-4 max-md:bottom-16">
            {isDirty && <span className="mr-auto text-sm text-muted">You have unsaved changes</span>}
            <Button
              look="dark"
              disabled={!isDirty}
              loading={save.isPending}
              onClick={() => save.mutate(undefined, { onSuccess: () => toast("Changes saved") })}
            >
              Save
            </Button>
          </div>
        </section>
      </div>
    </>
  );
}

/** Title, status, and the publish, unlist and delete actions. */
function Toolbar({ listing }: { listing: HostListing }) {
  const router = useRouter();
  const toast = useUi((state) => state.toast);
  const [dialog, setDialog] = useState<"unlist" | "delete" | null>(null);
  const isListed = listing.status === "listed";
  const switchStatus = useHostAction(
    () => api.post(`/host/listings/${listing.id}/${isListed ? "unlist" : "publish"}`),
    () => {
      setDialog(null);
      toast(isListed ? "Listing unlisted" : "Your listing is live!");
    },
  );
  return (
    <div className="mb-8 flex flex-wrap items-center gap-4">
      <Link href="/hosting/listings" aria-label="Your listings" className="grid size-10 place-items-center rounded-full hover:bg-soft">
        <ChevronLeft width={18} height={18} />
      </Link>
      <h1 className="text-[26px] font-semibold">{listingName(listing)}</h1>
      <ListingStatus status={listing.status} />
      <div className="ml-auto flex items-center gap-5 text-sm">
        {isListed && <Link href={`/rooms/${listing.id}`} className="font-semibold underline">View listing</Link>}
        <Button look="link" onClick={() => (isListed ? setDialog("unlist") : switchStatus.mutate())}>
          {isListed ? "Unlist" : "Publish"}
        </Button>
        <Button look="link" className="text-error" onClick={() => setDialog("delete")}>Delete</Button>
      </div>
      {dialog === "unlist" && (
        <ConfirmModal
          title="Unlist this listing?"
          onClose={() => setDialog(null)}
          confirm={<Button look="dark" loading={switchStatus.isPending} onClick={() => switchStatus.mutate()}>Unlist</Button>}
        >
          <p>It won&apos;t appear in search, and guests can&apos;t book it. Existing reservations stay as they are.</p>
        </ConfirmModal>
      )}
      {dialog === "delete" && (
        <DeleteListing listing={listing} onClose={() => setDialog(null)} onDeleted={() => router.push("/hosting/listings")} />
      )}
    </div>
  );
}
