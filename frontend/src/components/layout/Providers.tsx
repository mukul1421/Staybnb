"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { useUi } from "@/stores/ui";
import { Toasts } from "@/components/ui/misc";
import { SaveModal } from "@/components/wishlist/SaveModal";
import { LoginModal } from "@/components/login/LoginModal";

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Retrying won't fix a 4xx; a network blip or a waking server might be.
        retry: (failures, error) =>
          failures < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(createClient);
  const loginOpen = useUi((state) => state.login.open);
  const savingListingId = useUi((state) => state.savingListingId);
  return (
    <QueryClientProvider client={client}>
      {children}
      {loginOpen && <LoginModal />}
      {savingListingId !== null && <SaveModal listingId={savingListingId} />}
      <Toasts />
    </QueryClientProvider>
  );
}
