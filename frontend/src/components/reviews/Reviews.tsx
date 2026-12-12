"use client";

import { useDeferredValue, useState, type ComponentType, type SVGProps } from "react";
import {
  ChatIcon, CheckIcon, HomeIcon, LaurelIcon, MapIcon, MedalIcon, SearchIcon, StarIcon, TagIcon,
} from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Avatar, Skeleton, Stars } from "@/components/ui/misc";
import { Modal } from "@/components/ui/Modal";
import { useReviews, type ReviewSort } from "@/hooks/useListing";
import { formatRating, monthYear, parseUtc, plural } from "@/lib/format";
import type { ListingDetailData, Review, ReviewCategory } from "@/lib/types";

const CATEGORIES: [ReviewCategory, string, ComponentType<SVGProps<SVGSVGElement>>][] = [
  ["cleanliness", "Cleanliness", HomeIcon],
  ["accuracy", "Accuracy", CheckIcon],
  ["check_in", "Check-in", MedalIcon],
  ["communication", "Communication", ChatIcon],
  ["location", "Location", MapIcon],
  ["value", "Value", TagIcon],
];
const KEYWORDS = ["comfortable", "spotless", "quiet", "location", "view", "kitchen", "wifi", "check-in"];
const PREVIEW_COUNT = 6;

function yearsOnStaybnb(since: string): string {
  const years = Math.floor((Date.now() - parseUtc(since).getTime()) / (365 * 86_400_000));
  return years < 1 ? "New to Staybnb" : `${plural(years, "year")} on Staybnb`;
}

function ReviewCard({ review, clamp = false }: { review: Review; clamp?: boolean }) {
  return (
    <article>
      <div className="flex items-center gap-3">
        <Avatar name={review.author_name} src={review.author_avatar} />
        <div>
          <h4 className="font-semibold">{review.author_name}</h4>
          <p className="text-sm text-muted">{yearsOnStaybnb(review.author_since)}</p>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-sm">
        <Stars value={review.overall} /> · <span className="font-medium">{monthYear(review.published_at)}</span> ·
        <span className="text-muted">Stayed {plural(review.nights, "night")}</span>
      </p>
      <p className={`mt-1.5 ${clamp ? "line-clamp-3" : ""}`}>{review.body}</p>
      {!clamp && review.host_reply && (
        <p className="mt-3 border-l-2 border-line pl-4 text-sm">
          <span className="block font-semibold">Response from the host</span>
          {review.host_reply}
        </p>
      )}
    </article>
  );
}

/** Histogram plus six category averages, in a row or as a sidebar list. */
function RatingSummary({ listing, stacked = false }: { listing: ListingDetailData; stacked?: boolean }) {
  const total = Object.values(listing.rating_counts).reduce((sum, count) => sum + count, 0);
  const width = (star: number) => `${(100 * (listing.rating_counts[star] ?? 0)) / Math.max(1, total)}%`;
  return (
    <div className={stacked ? "divide-y divide-hair [&>*]:py-3" : "grid grid-cols-2 gap-y-6 divide-hair sm:grid-cols-4 lg:grid-cols-7 lg:divide-x"}>
      <div className="pr-4 text-xs">
        <div className="mb-1 text-sm font-medium">Overall rating</div>
        {[5, 4, 3, 2, 1].map((star) => (
          <div key={star} className="flex items-center gap-2">
            {star}
            <span className="h-1 flex-1 overflow-hidden rounded bg-line">
              <span className="block h-full bg-ink" style={{ width: width(star) }} />
            </span>
          </div>
        ))}
      </div>
      {CATEGORIES.map(([key, label, Icon]) => (
        <div key={key} className={stacked ? "flex items-center gap-4" : "flex flex-col lg:px-4"}>
          {stacked && <Icon />}
          <span className={stacked ? "flex-1" : "text-sm font-medium"}>{label}</span>
          <span className="font-semibold">{listing.category_averages[key]?.toFixed(1) ?? "–"}</span>
          {!stacked && <Icon width={28} height={28} className="mt-6" />}
        </div>
      ))}
    </div>
  );
}

function RatingHeading({ listing }: { listing: ListingDetailData }) {
  if (listing.rating === null) {
    return (
      <>
        <h2 className="text-2xl font-semibold">
          {listing.review_count ? plural(listing.review_count, "review") : "No reviews yet"}
        </h2>
        <p className="mt-2 mb-8 text-muted">The average rating will appear after 3 reviews.</p>
      </>
    );
  }
  if (!listing.is_guest_favorite) {
    return (
      <h2 className="mb-8 flex items-center gap-2 text-2xl font-semibold">
        <StarIcon width={20} height={20} /> {formatRating(listing.rating)} · {plural(listing.review_count, "review")}
      </h2>
    );
  }
  return (
    <div className="mb-10 text-center">
      <div className="flex items-center justify-center gap-3">
        <LaurelIcon width={56} height={100} />
        <span className="text-7xl font-bold tracking-tight">{formatRating(listing.rating)}</span>
        <LaurelIcon flip width={56} height={100} />
      </div>
      <h2 className="text-xl font-semibold">Guest favourite</h2>
      <p className="mx-auto max-w-sm text-muted">
        This home is a guest favourite based on ratings, reviews and reliability
      </p>
    </div>
  );
}

export function Reviews({ listing }: { listing: ListingDetailData }) {
  // Enough to fill the preview and count keywords without a second request.
  const { data } = useReviews(listing.id, { page_size: 50 });
  const [searching, setSearching] = useState<string | null>(null);
  const [explaining, setExplaining] = useState(false);

  const mentions = KEYWORDS.map((word) => ({
    word,
    count: data?.items.filter((review) => review.body.toLowerCase().includes(word)).length ?? 0,
  }))
    .filter(({ count }) => count > 1)
    .sort((a, b) => b.count - a.count);

  return (
    <section id="reviews" className="border-b border-line py-12">
      <RatingHeading listing={listing} />
      {listing.rating !== null && <RatingSummary listing={listing} />}

      {mentions.length > 0 && (
        <div className="mt-8 border-t border-hair pt-8">
          <h3 className="mb-3 font-semibold">Guests mention</h3>
          <div className="flex flex-wrap gap-2">
            {mentions.map(({ word, count }) => (
              <button key={word} type="button" onClick={() => setSearching(word)} className="rounded-full border border-line px-4 py-2 text-sm hover:border-ink">
                <span className="inline-block first-letter:uppercase">{word}</span> <span className="text-muted">{count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 grid gap-x-24 gap-y-10 md:grid-cols-2">
        {data
          ? data.items.slice(0, PREVIEW_COUNT).map((review) => <ReviewCard key={review.id} review={review} clamp />)
          : [0, 1].map((n) => <Skeleton key={n} className="h-32" />)}
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-6">
        {data && data.total > 0 && (
          <Button look="soft" onClick={() => setSearching("")}>
            Show {data.total === 1 ? "the review" : `all ${data.total} reviews`}
          </Button>
        )}
        <button type="button" onClick={() => setExplaining(true)} className="text-sm text-muted underline">
          Learn how reviews work
        </button>
      </div>

      {searching !== null && <ReviewsModal listing={listing} initialText={searching} onClose={() => setSearching(null)} />}
      {explaining && (
        <Modal title="How reviews work" onClose={() => setExplaining(false)}>
          <div className="space-y-4">
            <p>Only guests who completed a stay can review it, within 14 days of checkout.</p>
            <p>Guest and host reviews stay hidden until both are in or the 14 days are up, so neither side can react to the other.</p>
            <p>A listing&apos;s rating is the average of its overall scores, and appears once there are 3 reviews. Published reviews can&apos;t be edited.</p>
          </div>
        </Modal>
      )}
    </section>
  );
}

interface ReviewsModalProps {
  listing: ListingDetailData;
  initialText: string;
  onClose: () => void;
}

function ReviewsModal({ listing, initialText, onClose }: ReviewsModalProps) {
  const [text, setText] = useState(initialText);
  const [sort, setSort] = useState<ReviewSort>("recent");
  const { data } = useReviews(listing.id, { q: useDeferredValue(text), sort, page_size: 50 });

  return (
    <Modal title="Reviews" onClose={onClose} width="max-w-[1000px]">
      <div className="grid gap-10 md:grid-cols-[280px_1fr]">
        {listing.rating !== null && (
          <aside>
            <p className="mb-4 text-center text-5xl font-bold">{formatRating(listing.rating)}</p>
            <RatingSummary listing={listing} stacked />
          </aside>
        )}
        <div>
          <div className="mb-4 flex items-center justify-between gap-4">
            <h3 className="text-xl font-semibold">{plural(data?.total ?? 0, "review")}</h3>
            <select
              aria-label="Sort reviews"
              value={sort}
              onChange={(event) => setSort(event.target.value as ReviewSort)}
              className="rounded-full border border-line bg-surface px-4 py-2 text-sm"
            >
              <option value="recent">Most recent</option>
              <option value="highest">Highest rated</option>
              <option value="lowest">Lowest rated</option>
            </select>
          </div>
          <label className="mb-8 flex items-center gap-3 rounded-full border border-[#8c8c8c] px-4 py-3 focus-within:outline-2">
            <SearchIcon width={16} height={16} />
            <input
              type="search"
              aria-label="Search reviews"
              placeholder="Search reviews"
              value={text}
              onChange={(event) => setText(event.target.value)}
              className="w-full bg-transparent outline-none"
            />
          </label>
          <div className="space-y-8">{data?.items.map((review) => <ReviewCard key={review.id} review={review} />)}</div>
          {data?.total === 0 && <p className="text-muted">No reviews mention “{text}”.</p>}
        </div>
      </div>
    </Modal>
  );
}
