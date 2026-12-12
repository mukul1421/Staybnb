"use client";

import { useState } from "react";
import { StarInput } from "@/components/trips/ReviewModal";
import { Button } from "@/components/ui/Button";
import { ConfirmModal, Modal } from "@/components/ui/Modal";
import { useHostAction } from "@/hooks/useHosting";
import { api } from "@/lib/api";
import { useUi } from "@/stores/ui";

const REASONS = [
  "The dates aren't available",
  "The price or fees need updating",
  "The place needs repairs",
  "It's not a good fit for this guest",
  "Something else",
];

interface ReservationModalProps {
  /** API path of the booking. */
  url: string;
  guest: string;
  onClose: () => void;
}

/** Declining a request or cancelling a confirmed stay. Both need a reason. */
export function ReasonModal({ url, guest, kind, onClose }: ReservationModalProps & { kind: "decline" | "cancel" }) {
  const [reason, setReason] = useState("");
  const toast = useUi((state) => state.toast);
  const isCancel = kind === "cancel";
  const submit = useHostAction(
    () => api.post(`${url}/${kind}`, { reason }),
    () => {
      onClose();
      toast(isCancel ? `Reservation cancelled. ${guest} gets a full refund.` : "Request declined");
    },
  );
  return (
    <ConfirmModal
      title={isCancel ? "Cancel this reservation?" : "Decline this request?"}
      onClose={onClose}
      confirm={
        <Button look="dark" disabled={!reason} loading={submit.isPending} onClick={() => submit.mutate()}>
          {isCancel ? "Cancel reservation" : "Decline"}
        </Button>
      }
    >
      <p className="mb-4 text-muted">
        {isCancel
          ? `${guest} will be fully refunded, and it counts towards your cancellation rate.`
          : `${guest} won't be charged, and the dates open up again.`}
      </p>
      <label className="block font-semibold">
        Reason
        <select
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[#8c8c8c] bg-surface px-4 py-3 font-normal"
        >
          <option value="" disabled>Choose a reason</option>
          {REASONS.map((text) => <option key={text}>{text}</option>)}
        </select>
      </label>
    </ConfirmModal>
  );
}

const MIN_BODY = 10;

export function GuestReviewModal({ url, guest, onClose }: ReservationModalProps) {
  const [overall, setOverall] = useState(0);
  const [body, setBody] = useState("");
  const toast = useUi((state) => state.toast);
  const submit = useHostAction(
    () => api.post(`${url}/review`, { overall, body }),
    () => {
      onClose();
      toast(`Review sent. It appears once ${guest} reviews too, or after 14 days.`);
    },
  );
  const ready = overall > 0 && body.trim().length >= MIN_BODY;
  return (
    <Modal
      title={`Review ${guest}`}
      onClose={onClose}
      footer={
        <Button look="dark" className="ml-auto" disabled={!ready} loading={submit.isPending} onClick={() => submit.mutate()}>
          Submit review
        </Button>
      }
    >
      <StarInput label="How was hosting them?" value={overall} onChange={setOverall} />
      <label className="mt-4 block font-semibold">
        Public review
        <textarea
          rows={4}
          maxLength={2000}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="mt-2 w-full rounded-lg border border-[#8c8c8c] p-4 font-normal"
        />
      </label>
    </Modal>
  );
}
