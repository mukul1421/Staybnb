/** Search state lives in the URL: /s/Goa--India/homes?checkin=…&adults=2 */
import { toQueryString, type Query } from "./api";

export interface Guests {
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

export interface StaySearch extends Guests {
  location: string; // "Goa, India", or "" for anywhere
  checkin: string | null;
  checkout: string | null;
  flex_days: number;
}

export const EMPTY_SEARCH: StaySearch = {
  location: "",
  checkin: null,
  checkout: null,
  flex_days: 0,
  adults: 0,
  children: 0,
  infants: 0,
  pets: 0,
};

const ANYWHERE = "anywhere";
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const toSlug = (location: string): string =>
  location ? location.split(",").map((part) => part.trim().replace(/\s+/g, "-")).join("--") : ANYWHERE;

export function fromSlug(slug: string): string {
  const text = decodeURIComponent(slug);
  return text === ANYWHERE ? "" : text.split("--").map((part) => part.replace(/-/g, " ")).join(", ");
}

type ReadableParams = Pick<URLSearchParams, "get">;

function readCount(params: ReadableParams, key: string): number {
  const value = Number(params.get(key));
  return Number.isInteger(value) && value > 0 ? Math.min(value, 16) : 0;
}

/** Reads dates and guests, ignoring anything malformed in a hand-edited URL. */
export function readStay(params: ReadableParams, location = ""): StaySearch {
  const [checkin, checkout] = [params.get("checkin"), params.get("checkout")];
  const valid = checkin && checkout && ISO_DATE.test(checkin) && ISO_DATE.test(checkout) && checkin < checkout;
  return {
    location,
    checkin: valid ? checkin : null,
    checkout: valid ? checkout : null,
    flex_days: valid ? Math.min(readCount(params, "flex_days"), 14) : 0,
    adults: readCount(params, "adults"),
    children: readCount(params, "children"),
    infants: Math.min(readCount(params, "infants"), 5),
    pets: Math.min(readCount(params, "pets"), 5),
  };
}

/** Zeroes are dropped so links stay short. */
export function stayQuery(search: Partial<StaySearch>): Query {
  return {
    checkin: search.checkin,
    checkout: search.checkout,
    flex_days: search.flex_days || null,
    adults: search.adults || null,
    children: search.children || null,
    infants: search.infants || null,
    pets: search.pets || null,
  };
}

export const searchHref = (search: StaySearch, extra: Query = {}): string =>
  `/s/${encodeURIComponent(toSlug(search.location))}/homes${toQueryString({ ...stayQuery(search), ...extra })}`;

export const listingHref = (id: number, search: Partial<StaySearch> = {}): string =>
  `/rooms/${id}${toQueryString(stayQuery({ ...search, flex_days: 0 }))}`;
