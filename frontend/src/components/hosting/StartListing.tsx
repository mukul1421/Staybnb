"use client";

import { useRouter } from "next/navigation";
import { HouseArt } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { useHostAction } from "@/hooks/useHosting";
import { api } from "@/lib/api";
import type { HostListing } from "@/lib/types";

/** Creates the draft only when the host commits, so visits leave nothing behind. */
export function StartListing() {
  const router = useRouter();
  const start = useHostAction(
    () => api.post<HostListing>("/host/listings", { new_listing_promo: true }),
    ({ id }) => router.push(`/hosting/create/${id}`),
  );
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center py-16 text-center">
      <HouseArt width={120} height={120} />
      <h1 className="mt-6 text-4xl font-semibold">Let&apos;s create your listing</h1>
      <p className="mt-4 mb-8 text-lg text-muted">
        There are three short stages: describe your place, make it stand out, then set a price. Your progress is saved
        at every step.
      </p>
      <Button loading={start.isPending} onClick={() => start.mutate()}>Get started</Button>
    </div>
  );
}
