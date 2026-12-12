"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useAuthGate, useUser } from "@/hooks/useAuth";
import { api, errorMessage } from "@/lib/api";
import { firstName } from "@/lib/format";
import type { ListingDetailData } from "@/lib/types";
import { useUi } from "@/stores/ui";

/** The "Message host" button on a listing. */
export function ContactHost({ listing }: { listing: ListingDetailData }) {
  const { user } = useUser();
  const gate = useAuthGate();
  const [writing, setWriting] = useState(false);
  if (user?.id === listing.host.id) return <p className="text-muted">This is your listing.</p>;
  return (
    <>
      <Button look="dark" onClick={() => gate(() => setWriting(true), "Log in or sign up to message the host")}>Message host</Button>
      {writing && <WriteModal listing={listing} onClose={() => setWriting(false)} />}
    </>
  );
}

function WriteModal({ listing, onClose }: { listing: ListingDetailData; onClose: () => void }) {
  const router = useRouter();
  const client = useQueryClient();
  const toast = useUi((state) => state.toast);
  const [body, setBody] = useState("");
  const send = useMutation({
    mutationFn: () => api.post<{ id: number }>("/conversations", { listing_id: listing.id, body }),
    onSuccess: async ({ id }) => {
      await client.invalidateQueries({ queryKey: ["messages"] });
      router.push(`/messages/${id}`);
    },
    onError: (error) => toast(errorMessage(error)),
  });
  const name = firstName(listing.host.name);
  return (
    <Modal
      title={`Message ${name}`}
      onClose={onClose}
      footer={<Button look="dark" className="ml-auto" disabled={!body.trim()} loading={send.isPending} onClick={() => send.mutate()}>Send message</Button>}
    >
      <label className="block">
        <span className="mb-2 block text-muted">Ask {name} about {listing.title}.</span>
        <textarea
          rows={5}
          autoFocus
          maxLength={2000}
          aria-label="Your message"
          value={body}
          onChange={(event) => setBody(event.target.value)}
          className="w-full rounded-lg border border-edge p-4"
        />
      </label>
    </Modal>
  );
}
