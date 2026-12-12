"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StarIcon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { api, errorMessage } from "@/lib/api";
import { firstName } from "@/lib/format";
import type { Booking, ReviewCategory } from "@/lib/types";
import { useUi } from "@/stores/ui";

type ScoreKey = "overall" | ReviewCategory;

const SCORES: [ScoreKey, string][] = [
  ["overall", "Overall"], ["cleanliness", "Cleanliness"], ["accuracy", "Accuracy"], ["check_in", "Check-in"],
  ["communication", "Communication"], ["location", "Location"], ["value", "Value"],
];
const MIN_BODY = 10;

export function StarInput({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <fieldset className="flex items-center justify-between py-2">
      <legend className="float-left">{label}</legend>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((star) => (
          <label key={star} className="cursor-pointer rounded p-1 has-focus-visible:outline-2">
            <input type="radio" name={label} value={star} checked={value === star} onChange={() => onChange(star)} className="sr-only" aria-label={`${star} out of 5`} />
            <StarIcon width={24} height={24} className={star <= value ? "" : "text-line"} />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ReviewModal({ trip, onClose }: { trip: Booking; onClose: () => void }) {
  const [scores, setScores] = useState<Partial<Record<ScoreKey, number>>>({});
  const [body, setBody] = useState("");
  const [note, setNote] = useState("");
  const client = useQueryClient();
  const toast = useUi((state) => state.toast);
  const ready = SCORES.every(([key]) => scores[key]) && body.trim().length >= MIN_BODY;

  const submit = useMutation({
    mutationFn: () => api.post(`/bookings/${trip.confirmation_code}/review`, { ...scores, body, private_note: note }),
    onSuccess: async () => {
      toast("Thanks! Your review will appear once your host reviews too, or after 14 days.");
      onClose();
      await client.invalidateQueries();
    },
    onError: (error) => toast(errorMessage(error)),
  });

  return (
    <Modal title="Write a review" onClose={onClose} footer={<Button look="dark" className="ml-auto" disabled={!ready} loading={submit.isPending} onClick={() => submit.mutate()}>Submit review</Button>}>
      <h3 className="mb-3 text-xl font-semibold">How was your stay at {trip.listing_title}?</h3>
      {SCORES.map(([key, label]) => <StarInput key={key} label={label} value={scores[key] ?? 0} onChange={(value) => setScores({ ...scores, [key]: value })} />)}
      <label className="mt-6 block font-semibold">Public review
        <textarea rows={4} maxLength={2000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="What should other guests know?" className="mt-2 w-full rounded-lg border border-[#8c8c8c] p-4 font-normal" />
      </label>
      <label className="mt-4 block font-semibold">Private note to {firstName(trip.host_name)} <span className="font-normal text-muted">(optional)</span>
        <textarea rows={2} maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} className="mt-2 w-full rounded-lg border border-[#8c8c8c] p-4 font-normal" />
      </label>
    </Modal>
  );
}
