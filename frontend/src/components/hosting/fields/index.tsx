"use client";

import dynamic from "next/dynamic";
import { AmenityIcon, CategoryIcon } from "@/components/icons";
import { Field } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/misc";
import { Stepper } from "@/components/ui/Stepper";
import type { FieldsProps } from "@/hooks/useHosting";
import { useAmenities, useCategories } from "@/hooks/useListings";
import { useMoney } from "@/hooks/useMoney";
import { api } from "@/lib/api";
import { plural, POLICY_TEXT } from "@/lib/format";
import { toggled } from "@/lib/toggled";
import type { Policy, PrivacyType, SearchResult } from "@/lib/types";
import { Choice, MoneyField, NumberField, SelectField, Toggle } from "./inputs";

export { PhotoFields } from "./PhotoFields";

const PinMap = dynamic(() => import("./PinMap"), { ssr: false, loading: () => <Skeleton className="size-full" /> });

const PROPERTY_TYPES = ["House", "Apartment", "Villa", "Cottage", "Cabin", "Townhouse", "Guesthouse", "Farm stay", "Houseboat", "Treehouse", "Tent", "Tiny home"];
const PRIVACY: [PrivacyType, string, string][] = [
  ["entire", "An entire place", "Guests have the whole place to themselves."],
  ["room", "A room", "Guests have their own room, plus access to shared spaces."],
  ["shared", "A shared room", "Guests sleep in a room shared with you or others."],
];
const HOUSE_RULES = ["No parties or events", "Quiet hours after 10 pm", "No smoking indoors", "No shoes indoors"];
const SAFETY = ["Exterior security camera on property", "Noise decibel monitor on property", "Weapons stored on property", "Must climb stairs"];
const GRID = "grid grid-cols-2 gap-3 sm:grid-cols-3";

export function TypeFields({ values, change }: FieldsProps) {
  return (
    <div className={GRID}>
      {PROPERTY_TYPES.map((type) => <Choice key={type} title={type} selected={values.property_type === type} onSelect={() => change({ property_type: type })} />)}
    </div>
  );
}

export function PrivacyFields({ values, change }: FieldsProps) {
  return (
    <div className="grid gap-3">
      {PRIVACY.map(([key, title, text]) => <Choice key={key} title={title} text={text} selected={values.privacy_type === key} onSelect={() => change({ privacy_type: key })} />)}
    </div>
  );
}

export function LocationFields({ values, change }: FieldsProps) {
  /** Starts the pin near other homes in the same city, if we know any. */
  const placePin = async () => {
    if (!values.city || values.lat || values.lng) return;
    const nearby = await api.get<SearchResult>("/listings", { location: values.city, page_size: 1 }).catch(() => null);
    const match = nearby?.items[0];
    if (match) change({ lat: match.lat, lng: match.lng });
  };
  const field = (key: "address" | "city" | "region" | "country", label: string, props = {}) => (
    <Field label={label} value={values[key]} onChange={(event) => change({ [key]: event.target.value })} {...props} />
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {field("address", "Street address", { className: "sm:col-span-2", maxLength: 200, placeholder: "Flat, building and street" })}
      {field("city", "City", { maxLength: 80, onBlur: placePin })}
      {field("region", "State", { maxLength: 80 })}
      {field("country", "Country", { maxLength: 80 })}
      <p className="self-end text-sm text-muted">Guests only see the address once their booking is confirmed.</p>
      <div className="sm:col-span-2">
        <p className="mb-2 font-semibold">{values.lat || values.lng ? "Drag the pin to the right spot" : "Click the map to place your pin"}</p>
        <div className="h-80 overflow-hidden rounded-xl">
          <PinMap lat={values.lat} lng={values.lng} onMove={(lat, lng) => change({ lat, lng })} />
        </div>
      </div>
    </div>
  );
}

export function BasicsFields({ values, change }: FieldsProps) {
  return (
    <div className="divide-y divide-hair">
      <Stepper label="Guests" min={1} value={values.max_guests} onChange={(max_guests) => change({ max_guests, included_guests: Math.min(values.included_guests, max_guests) })} />
      <Stepper label="Bedrooms" hint="Use 0 for a studio" value={values.bedrooms} onChange={(bedrooms) => change({ bedrooms })} />
      <Stepper label="Beds" min={1} value={values.beds} onChange={(beds) => change({ beds })} />
      <Stepper label="Bathrooms" value={values.bathrooms} onChange={(bathrooms) => change({ bathrooms })} />
    </div>
  );
}

export function AmenityFields({ values, change }: FieldsProps) {
  const { data = [] } = useAmenities();
  const groups = [...new Set(data.map((amenity) => amenity.group))];
  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <section key={group}>
          <h3 className="mb-3 font-semibold">{group}</h3>
          <div className={GRID}>
            {data.filter((amenity) => amenity.group === group).map(({ id, name, icon_key }) => (
              <Choice key={id} title={name} icon={<AmenityIcon name={icon_key} />} selected={values.amenity_ids.includes(id)}
                onSelect={() => change({ amenity_ids: toggled(values.amenity_ids, id) })} />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function CategoryFields({ values, change }: FieldsProps) {
  const { data = [] } = useCategories();
  return (
    <div className={GRID}>
      {data.map(({ slug, label }) => (
        <Choice key={slug} title={label} icon={<CategoryIcon slug={slug} />} selected={values.category_slugs.includes(slug)}
          onSelect={() => change({ category_slugs: toggled(values.category_slugs, slug) })} />
      ))}
    </div>
  );
}

/** Guest service fee, for the estimate only. The server does the real maths. */
const GUEST_FEE = 0.14;

const TITLE_MAX = 50;
const DESCRIPTION_MAX = 2000;
const BOX = "w-full rounded-lg border border-[#8c8c8c] p-4";

export function TextFields({ values, change }: FieldsProps) {
  return (
    <div className="space-y-6">
      <label className="block">
        <span className="mb-1 block font-semibold">Title</span>
        <textarea rows={2} maxLength={TITLE_MAX} value={values.title} onChange={(event) => change({ title: event.target.value.replace(/\n/g, " ") })} placeholder="Short titles work best" className={`${BOX} text-xl`} />
        <span className="text-sm text-muted">{values.title.length}/{TITLE_MAX}</span>
      </label>
      <label className="block">
        <span className="mb-1 block font-semibold">Description</span>
        <textarea rows={7} maxLength={DESCRIPTION_MAX} value={values.description} onChange={(event) => change({ description: event.target.value })} placeholder="Share what makes your place special" className={BOX} />
        <span className="text-sm text-muted">{values.description.length}/{DESCRIPTION_MAX}</span>
      </label>
    </div>
  );
}

export function BookingFields({ values, change }: FieldsProps) {
  return (
    <div className="space-y-8">
      <div className="grid gap-3">
        <Choice title="Approve every request" text="You have 24 hours to accept or decline each booking." selected={!values.instant_book} onSelect={() => change({ instant_book: false })} />
        <Choice title="Use Instant Book" text="Guests can book open dates straight away." selected={values.instant_book} onSelect={() => change({ instant_book: true })} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(POLICY_TEXT).map(([key, policy]) => (
          <Choice key={key} title={`${policy.name} cancellation`} text={policy.rules[0]} selected={values.cancellation_policy === key} onSelect={() => change({ cancellation_policy: key as Policy })} />
        ))}
      </div>
    </div>
  );
}

export function PriceFields({ values, change }: FieldsProps) {
  const money = useMoney();
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <MoneyField label="Price per night" value={values.base_price} onChange={(base_price) => change({ base_price })}
        hint={values.base_price ? `Guests pay about ${money(values.base_price * (1 + GUEST_FEE))} a night with the service fee.` : undefined} />
      <MoneyField label="Friday and Saturday" value={values.weekend_price ?? 0} onChange={(price) => change({ weekend_price: price || null })} hint="Leave at 0 to use the normal price." />
      <MoneyField label="Cleaning fee per stay" value={values.cleaning_fee} onChange={(cleaning_fee) => change({ cleaning_fee })} />
      <MoneyField label="Extra guest fee per night" value={values.extra_guest_fee} onChange={(extra_guest_fee) => change({ extra_guest_fee })} hint={`Charged for each guest after ${values.included_guests}.`} />
      <div className="sm:col-span-2">
        <Stepper label="Guests included in the price" min={1} max={values.max_guests} value={values.included_guests} onChange={(included_guests) => change({ included_guests })} />
        <Toggle label="Pets allowed" hint="Assistance animals are always allowed." checked={values.pets_allowed} onChange={(pets_allowed) => change({ pets_allowed })} />
        {values.pets_allowed && <MoneyField label="Pet fee per stay" value={values.pet_fee} onChange={(pet_fee) => change({ pet_fee })} />}
      </div>
    </div>
  );
}

export function DiscountFields({ values, change }: FieldsProps) {
  return (
    <div>
      <Toggle label="New listing promotion" hint="20% off your first 3 bookings" checked={values.new_listing_promo} onChange={(new_listing_promo) => change({ new_listing_promo })} />
      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <NumberField label="Weekly discount" suffix="%" max={90} value={values.weekly_discount_pct} onChange={(weekly_discount_pct) => change({ weekly_discount_pct })} hint="For stays of 7 nights or more" />
        <NumberField label="Monthly discount" suffix="%" max={90} value={values.monthly_discount_pct} onChange={(monthly_discount_pct) => change({ monthly_discount_pct })} hint="For stays of 28 nights or more" />
      </div>
    </div>
  );
}

const HOURS = Array.from({ length: 24 }, (_, hour): [string, string] => {
  const label = `${hour % 12 || 12}:00 ${hour < 12 ? "am" : "pm"}`;
  return [`${String(hour).padStart(2, "0")}:00:00`, label];
});

export function AvailabilityFields({ values, change }: FieldsProps) {
  return (
    <div className="grid gap-5 sm:grid-cols-2">
      <NumberField label="Minimum nights" max={365} value={values.min_nights} onChange={(nights) => change({ min_nights: Math.max(1, nights) })} />
      <NumberField label="Maximum nights" max={730} value={values.max_nights} onChange={(nights) => change({ max_nights: Math.max(1, nights) })} />
      <SelectField label="Advance notice" value={values.advance_notice_days} onChange={(days) => change({ advance_notice_days: Number(days) })}
        options={[[0, "Same day"], ...[1, 2, 3, 7].map((days): [number, string] => [days, plural(days, "day")])]} />
      <SelectField label="Preparation between stays" value={values.prep_days} onChange={(days) => change({ prep_days: Number(days) })}
        options={[[0, "None"], [1, "1 night"], [2, "2 nights"]]} />
      <SelectField label="How far ahead guests can book" value={values.window_months} onChange={(months) => change({ window_months: Number(months) })}
        options={[3, 6, 9, 12, 24].map((months): [number, string] => [months, `${months} months`])} />
      <span className="max-sm:hidden" />
      <SelectField label="Check-in after" value={values.check_in_time} options={HOURS} onChange={(check_in_time) => change({ check_in_time })} />
      <SelectField label="Checkout before" value={values.check_out_time} options={HOURS} onChange={(check_out_time) => change({ check_out_time })} />
    </div>
  );
}

export function RulesFields({ values, change }: FieldsProps) {
  const checklist = (key: "house_rules" | "safety", presets: string[]) =>
    [...new Set([...presets, ...values[key]])].map((item) => (
      <Toggle key={item} label={item} checked={values[key].includes(item)} onChange={() => change({ [key]: toggled(values[key], item) })} />
    ));
  return (
    <div className="space-y-8">
      <section><h3 className="text-lg font-semibold">House rules</h3><div className="divide-y divide-hair">{checklist("house_rules", HOUSE_RULES)}</div></section>
      <section><h3 className="text-lg font-semibold">Does your place have any of these?</h3><div className="divide-y divide-hair">{checklist("safety", SAFETY)}</div></section>
    </div>
  );
}
