import { differenceInCalendarDays, format, isSameMonth, isSameYear, parseISO } from "date-fns";
import type { ListingCardData, Policy, PrivacyType } from "./types";

export type Currency = "INR" | "USD";

/** The currency switch is cosmetic: a fixed rate, and bookings stay in INR. */
const INR_PER_USD = 85;

export function formatMoney(minor: number, currency: Currency = "INR"): string {
  const amount = currency === "USD" ? minor / 100 / INR_PER_USD : minor / 100;
  return new Intl.NumberFormat(currency === "USD" ? "en-US" : "en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

export const toISODate = (day: Date): string => format(day, "yyyy-MM-dd");

export function nightsBetween(checkin: string, checkout: string): number {
  return differenceInCalendarDays(parseISO(checkout), parseISO(checkin));
}

export const shortDate = (iso: string): string => format(parseISO(iso), "d MMM");
export const longDate = (iso: string): string => format(parseISO(iso), "EEE, d MMM yyyy");
export const monthYear = (iso: string): string => format(parseISO(iso), "MMMM yyyy");

/** "12 – 17 Jan", "28 Jan – 2 Feb", or with years when they differ. */
export function dateRange(checkin: string, checkout: string): string {
  const [from, to] = [parseISO(checkin), parseISO(checkout)];
  if (!isSameYear(from, to)) return `${format(from, "d MMM yyyy")} – ${format(to, "d MMM yyyy")}`;
  if (isSameMonth(from, to)) return `${format(from, "d")} – ${format(to, "d MMM")}`;
  return `${format(from, "d MMM")} – ${format(to, "d MMM")}`;
}

/** "14:00:00" -> "2:00 pm" */
export function clockTime(time: string): string {
  return format(parseISO(`2000-01-01T${time}`), "h:mm aaa");
}

/** Server timestamps are UTC without a zone suffix. */
export const parseUtc = (timestamp: string): Date => parseISO(`${timestamp}Z`);

export const firstName = (name: string): string => name.split(" ")[0];

export const formatRating = (rating: number): string =>
  rating % 1 === 0 ? rating.toFixed(1) : String(rating);

const GENERIC_HOMES = new Set(["House", "Villa", "Cottage", "Townhouse"]);

/** Card heading, e.g. "Home in Goa", "Flat in Mumbai", "Room in Jaipur". */
export function cardHeading(listing: Pick<ListingCardData, "property_type" | "privacy_type" | "city">): string {
  let kind = listing.property_type;
  if (listing.privacy_type !== "entire") kind = "Room";
  else if (GENERIC_HOMES.has(kind)) kind = "Home";
  else if (kind === "Apartment") kind = "Flat";
  return `${kind} in ${listing.city}`;
}

export function placeHeading(privacy: PrivacyType, propertyType: string): string {
  if (privacy === "room") return `Room in ${propertyType.toLowerCase()}`;
  if (privacy === "shared") return `Shared room in ${propertyType.toLowerCase()}`;
  return GENERIC_HOMES.has(propertyType) ? "Entire home" : `Entire ${propertyType.toLowerCase()}`;
}

export function guestSummary(guests: { adults: number; children: number; infants: number; pets: number }): string {
  const parts = [plural(guests.adults + guests.children, "guest")];
  if (guests.infants) parts.push(plural(guests.infants, "infant"));
  if (guests.pets) parts.push(plural(guests.pets, "pet"));
  return parts.join(", ");
}

export const POLICY_TEXT: Record<Policy, { name: string; days: number; rules: string[] }> = {
  flexible: {
    name: "Flexible",
    days: 1,
    rules: [
      "Full refund if you cancel at least 24 hours before check-in.",
      "After that, the first night isn't refunded.",
      "After check-in, you pay for the nights you stayed plus one more.",
    ],
  },
  moderate: {
    name: "Moderate",
    days: 5,
    rules: [
      "Full refund if you cancel at least 5 days before check-in.",
      "After that, you pay for the first night and half of the remaining nights.",
      "After check-in, you pay for the nights you stayed, one more, and half of the rest.",
    ],
  },
  limited: {
    name: "Limited",
    days: 14,
    rules: [
      "Full refund if you cancel at least 14 days before check-in.",
      "Half of the nightly cost back between 14 and 7 days before check-in.",
      "No refund for nights within 7 days of check-in.",
    ],
  },
  firm: {
    name: "Firm",
    days: 30,
    rules: [
      "Full refund if you cancel at least 30 days before check-in.",
      "Half of the nightly cost back between 30 and 7 days before check-in.",
      "No refund for nights within 7 days of check-in.",
    ],
  },
};
