/** Mirrors backend/app/schemas. Money is in minor units; dates are YYYY-MM-DD. */

export type PrivacyType = "entire" | "room" | "shared";
export type Policy = "flexible" | "moderate" | "limited" | "firm";

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  bio: string;
  languages: string[];
  is_host: boolean;
  is_superhost: boolean;
  created_at: string;
}

export interface Price {
  nights: number;
  nightly_subtotal: number;
  average_nightly: number;
  discount: number;
  discount_label: string;
  cleaning_fee: number;
  extra_guest_fee: number;
  pet_fee: number;
  service_fee: number;
  total_before_taxes: number;
  taxes: number;
  total: number;
}

export interface Quote {
  price: Price | null;
  error: string | null;
  error_code: string | null;
}

export interface ListingCardData {
  id: number;
  title: string;
  property_type: string;
  privacy_type: PrivacyType;
  city: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  photos: string[];
  rating: number | null;
  review_count: number;
  is_guest_favorite: boolean;
  is_superhost: boolean;
  bedrooms: number;
  beds: number;
  max_guests: number;
  base_price: number;
  currency: string;
  check_in: string | null;
  check_out: string | null;
  price: Price | null;
}

export interface SearchResult {
  items: ListingCardData[];
  total_count: number;
  page: number;
  page_count: number;
  price_min: number;
  price_max: number;
  price_histogram: { start: number; count: number }[];
}

export interface Amenity {
  id: number;
  name: string;
  group: string;
  icon_key: string;
}

export interface Category {
  slug: string;
  label: string;
}

export interface Place {
  name: string;
  region: string;
  country: string;
  listing_count: number;
}

export type ReviewCategory =
  | "cleanliness"
  | "accuracy"
  | "check_in"
  | "communication"
  | "location"
  | "value";

export interface ListingDetailData extends ListingCardData {
  description: string;
  neighbourhood_text: string;
  bathrooms: number;
  included_guests: number;
  min_nights: number;
  max_nights: number;
  instant_book: boolean;
  cancellation_policy: Policy;
  check_in_time: string;
  check_out_time: string;
  pets_allowed: boolean;
  house_rules: string[];
  safety: string[];
  highlights: string[];
  rooms: { name: string; bed_types: string[] }[];
  amenities: Amenity[];
  category_averages: Partial<Record<ReviewCategory, number>>;
  rating_counts: Record<string, number>;
  host: {
    id: number;
    name: string;
    avatar_url: string | null;
    bio: string;
    languages: string[];
    is_superhost: boolean;
    years_hosting: number;
    response_rate: number | null;
    review_count: number;
    rating: number | null;
  };
}

export interface Availability {
  first_date: string;
  last_date: string;
  min_nights: number;
  max_nights: number;
  busy: { start: string; end: string }[];
}

export interface Review {
  id: number;
  author_name: string;
  author_avatar: string | null;
  author_since: string;
  overall: number;
  body: string;
  host_reply: string | null;
  nights: number;
  published_at: string;
}

export interface GuestReviewsData {
  rating: number | null;
  items: {
    id: number;
    host_name: string;
    host_avatar: string | null;
    overall: number;
    body: string;
    published_at: string;
  }[];
}

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "declined"
  | "expired"
  | "cancelled_by_guest"
  | "cancelled_by_host"
  | "completed";

export interface Booking {
  id: number;
  confirmation_code: string;
  status: BookingStatus;
  instant: boolean;
  check_in: string;
  check_out: string;
  check_in_time: string;
  check_out_time: string;
  adults: number;
  children: number;
  infants: number;
  pets: number;
  price: Price;
  currency: string;
  host_payout: number | null;
  refund_amount: number;
  card_last4: string;
  cancellation_policy: Policy;
  free_cancellation_until: string;
  expires_at: string | null;
  created_at: string;
  guest_message: string;
  listing_id: number;
  listing_title: string;
  listing_photo: string | null;
  property_type: string;
  city: string;
  country: string;
  address: string | null;
  house_rules: string[];
  host_name: string;
  host_avatar: string | null;
  guest_name: string;
  guest_avatar: string | null;
  can_review: boolean;
  can_cancel: boolean;
}

export interface CancelPreview {
  paid: number;
  refund: number;
  is_full: boolean;
  currency: string;
}

export interface WishlistSummary {
  id: number;
  name: string;
  share_token: string;
  listing_ids: number[];
  covers: string[];
}

export interface WishlistDetail {
  id: number;
  name: string;
  share_token: string | null;
  items: {
    listing: ListingCardData;
    note: string;
    saved_checkin: string | null;
    saved_checkout: string | null;
    saved_guests: number | null;
  }[];
}

export interface HostListing {
  id: number;
  status: "draft" | "listed" | "unlisted";
  title: string;
  description: string;
  property_type: string;
  privacy_type: PrivacyType;
  address: string;
  city: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  max_guests: number;
  bedrooms: number;
  beds: number;
  bathrooms: number;
  currency: string;
  base_price: number;
  weekend_price: number | null;
  cleaning_fee: number;
  extra_guest_fee: number;
  included_guests: number;
  pet_fee: number;
  weekly_discount_pct: number;
  monthly_discount_pct: number;
  new_listing_promo_remaining: number;
  min_nights: number;
  max_nights: number;
  advance_notice_days: number;
  prep_days: number;
  window_months: number;
  check_in_time: string;
  check_out_time: string;
  instant_book: boolean;
  cancellation_policy: Policy;
  pets_allowed: boolean;
  house_rules: string[];
  safety: string[];
  highlights: string[];
  amenities: Amenity[];
  category_slugs: string[];
  photos: string[];
  rating: number | null;
  review_count: number;
}

type ReadOnlyFields =
  | "id" | "status" | "currency" | "amenities" | "rating" | "review_count"
  | "new_listing_promo_remaining";

export type ListingPatch = Partial<Omit<HostListing, ReadOnlyFields>> & {
  amenity_ids?: number[];
  new_listing_promo?: boolean;
};

export interface HostToday {
  pending: Booking[];
  checking_out: Booking[];
  hosting: Booking[];
  arriving_soon: Booking[];
  upcoming: Booking[];
}

export interface CalendarDay {
  day: string;
  price: number;
  is_blocked: boolean;
  booking_code: string | null;
  guest_name: string | null;
}

export interface Earnings {
  currency: string;
  this_month: number;
  upcoming: number;
  months: { month: string; amount: number }[];
}

export interface SuperhostProgress {
  is_superhost: boolean;
  criteria: { key: string; label: string; target: string; current: string; met: boolean }[];
}

export interface AppNotification {
  id: number;
  type: string;
  payload: { code?: string; listing?: string };
  read_at: string | null;
  created_at: string;
}

export type Role = "guest" | "host";

interface ConversationHeader {
  id: number;
  role: Role;
  listing_id: number;
  listing_title: string;
  listing_photo: string | null;
  other_name: string;
  other_avatar: string | null;
}

export interface Conversation extends ConversationHeader {
  last_message: string;
  last_message_at: string;
  unread: number;
}

export interface Message {
  id: number;
  sender_id: number;
  body: string;
  created_at: string;
}

export interface Thread extends ConversationHeader {
  booking: { confirmation_code: string; status: BookingStatus; check_in: string; check_out: string } | null;
  messages: Message[];
}

export interface HostReview {
  id: number;
  listing_title: string;
  author_name: string;
  author_avatar: string | null;
  overall: number;
  body: string;
  private_note: string;
  host_reply: string | null;
  published_at: string;
}
