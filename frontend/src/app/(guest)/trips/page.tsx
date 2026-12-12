import type { Metadata } from "next";
import { RequireLogin } from "@/components/layout/RequireLogin";
import { TripsList } from "@/components/trips/TripsList";

export const metadata: Metadata = { title: "Trips" };

export default function TripsPage() {
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10">
      <RequireLogin title="Trips" message="You can see your trips once you've logged in."><TripsList /></RequireLogin>
    </main>
  );
}
