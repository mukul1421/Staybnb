"use client";

import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Avatar, EmptyState, ErrorState, Skeleton, Stars } from "@/components/ui/misc";
import { Modal } from "@/components/ui/Modal";
import { HOST, useHostAction } from "@/hooks/useHosting";
import { api, errorMessage } from "@/lib/api";
import { firstName, parseUtc } from "@/lib/format";
import type { HostReview } from "@/lib/types";

export function HostReviews() {
  const { data, error, refetch } = useQuery({
    queryKey: [...HOST, "reviews"],
    queryFn: () => api.get<HostReview[]>("/host/reviews"),
  });
  const [replyingTo, setReplyingTo] = useState<HostReview | null>(null);
  if (error && !data) return <ErrorState message={errorMessage(error)} onRetry={() => refetch()} />;
  return (
    <div className="max-w-3xl">
      <h1 className="mb-6 text-[32px] font-semibold">Guest reviews</h1>
      {!data && <Skeleton className="h-64" />}
      {data?.length === 0 && <EmptyState title="No reviews yet">Reviews appear here after guests complete a stay.</EmptyState>}
      <ul className="divide-y divide-hair">
        {data?.map((review) => <ReviewItem key={review.id} review={review} onReply={() => setReplyingTo(review)} />)}
      </ul>
      {replyingTo && <ReplyModal review={replyingTo} onClose={() => setReplyingTo(null)} />}
    </div>
  );
}

function ReviewItem({ review, onReply }: { review: HostReview; onReply: () => void }) {
  return (
    <li className="py-6">
      <div className="flex items-center gap-3">
        <Avatar name={review.author_name} src={review.author_avatar} />
        <div className="min-w-0">
          <h2 className="font-semibold">{review.author_name}</h2>
          <p className="truncate text-sm text-muted">{review.listing_title}</p>
        </div>
      </div>
      <p className="mt-3 flex items-center gap-2 text-sm"><Stars value={review.overall} /> {format(parseUtc(review.published_at), "MMMM yyyy")}</p>
      <p className="mt-2">{review.body}</p>
      {review.private_note && <p className="mt-3 rounded-lg bg-soft p-3 text-sm"><strong>Only you can see this:</strong> {review.private_note}</p>}
      {review.host_reply && <p className="mt-3 border-l-2 border-line pl-4 text-sm"><strong>Your reply:</strong> {review.host_reply}</p>}
      <Button look="link" className="mt-3 text-sm" onClick={onReply}>{review.host_reply ? "Edit reply" : "Reply"}</Button>
    </li>
  );
}

function ReplyModal({ review, onClose }: { review: HostReview; onClose: () => void }) {
  const [reply, setReply] = useState(review.host_reply ?? "");
  const send = useHostAction(() => api.post(`/host/reviews/${review.id}/reply`, { reply: reply.trim() }), onClose);
  return (
    <Modal
      title={`Reply to ${firstName(review.author_name)}`}
      onClose={onClose}
      footer={<Button look="dark" className="ml-auto" disabled={!reply.trim()} loading={send.isPending} onClick={() => send.mutate()}>Post reply</Button>}
    >
      <label className="block">
        <span className="mb-2 block text-muted">Everyone can see your reply under the review.</span>
        <textarea rows={5} autoFocus maxLength={1000} aria-label="Your reply" value={reply} onChange={(event) => setReply(event.target.value)} className="w-full rounded-lg border border-edge p-4" />
      </label>
    </Modal>
  );
}
