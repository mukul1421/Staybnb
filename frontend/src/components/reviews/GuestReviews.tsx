"use client";

import { useQuery } from "@tanstack/react-query";
import { Avatar, ErrorState, Rating, Skeleton, Stars } from "@/components/ui/misc";
import { Modal } from "@/components/ui/Modal";
import { api, errorMessage } from "@/lib/api";
import { monthYear, plural } from "@/lib/format";
import type { GuestReviewsData } from "@/lib/types";

interface GuestReviewsProps {
  /** API path: the signed-in guest's own reviews, or those behind a reservation. */
  url: string;
  empty: string;
}

/** What hosts have written about a guest. */
export function GuestReviews({ url, empty }: GuestReviewsProps) {
  const { data, error, refetch } = useQuery({
    queryKey: ["guest-reviews", url],
    queryFn: () => api.get<GuestReviewsData>(url),
  });
  if (error && !data) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-32" />;
  if (data.items.length === 0) return <p className="text-muted">{empty}</p>;
  return (
    <>
      <p className="font-medium"><Rating value={data.rating} /> · {plural(data.items.length, "review")} from hosts</p>
      <ul className="divide-y divide-hair">
        {data.items.map((review) => (
          <li key={review.id} className="py-5">
            <div className="flex items-center gap-3">
              <Avatar name={review.host_name} src={review.host_avatar} size={40} />
              <div>
                <p className="font-semibold">{review.host_name}</p>
                <p className="flex items-center gap-2 text-sm text-muted"><Stars value={review.overall} /> {monthYear(review.published_at)}</p>
              </div>
            </div>
            <p className="mt-3">{review.body}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

export function GuestReviewsModal({ guest, url, onClose }: { guest: string; url: string; onClose: () => void }) {
  return (
    <Modal title={`About ${guest}`} onClose={onClose}>
      <GuestReviews url={url} empty={`No hosts have reviewed ${guest} yet.`} />
    </Modal>
  );
}
