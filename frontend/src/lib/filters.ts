import type { Query } from "./api";

export interface Filters {
  min_price: number | null;
  max_price: number | null;
  type_of_place: "room" | "entire" | null;
  property_types: string[];
  bedrooms: number;
  beds: number;
  bathrooms: number;
  amenities: number[];
  instant_book: boolean;
  self_check_in: boolean;
  free_cancellation: boolean;
  allows_pets: boolean;
  guest_favorite: boolean;
  superhost: boolean;
  luxe: boolean;
  host_languages: string[];
}

export const NO_FILTERS: Filters = {
  min_price: null, max_price: null, type_of_place: null, property_types: [],
  bedrooms: 0, beds: 0, bathrooms: 0, amenities: [],
  instant_book: false, self_check_in: false, free_cancellation: false, allows_pets: false,
  guest_favorite: false, superhost: false, luxe: false, host_languages: [],
};

export function readFilters(params: Pick<URLSearchParams, "get" | "getAll">): Filters {
  const number = (key: string) => Math.max(0, Math.floor(Number(params.get(key)) || 0));
  const flag = (key: string) => params.get(key) === "true";
  const type = params.get("type_of_place");
  return {
    min_price: number("min_price") || null,
    max_price: number("max_price") || null,
    type_of_place: type === "room" || type === "entire" ? type : null,
    property_types: params.getAll("property_types"),
    bedrooms: number("bedrooms"),
    beds: number("beds"),
    bathrooms: number("bathrooms"),
    amenities: params.getAll("amenities").map(Number).filter(Number.isInteger),
    instant_book: flag("instant_book"),
    self_check_in: flag("self_check_in"),
    free_cancellation: flag("free_cancellation"),
    allows_pets: flag("allows_pets"),
    guest_favorite: flag("guest_favorite"),
    superhost: flag("superhost"),
    luxe: flag("luxe"),
    host_languages: params.getAll("host_languages"),
  };
}

export const filterQuery = (filters: Filters): Query => ({
  ...filters,
  bedrooms: filters.bedrooms || null,
  beds: filters.beds || null,
  bathrooms: filters.bathrooms || null,
});

/** The number on the Filters button. A price range counts once. */
export function countFilters({ min_price, max_price, ...rest }: Filters): number {
  const price = min_price !== null || max_price !== null ? 1 : 0;
  return Object.values(rest).reduce<number>(
    (total, value) => total + (Array.isArray(value) ? value.length : value ? 1 : 0),
    price,
  );
}
