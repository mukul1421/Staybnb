import type { Metadata } from "next";
import { RequireLogin } from "@/components/layout/RequireLogin";
import { TripPage } from "@/components/trips/TripPage";

export const metadata: Metadata = { title: "Your reservation" };

export default async function ReservationPage({ params }: PageProps<"/trips/[code]">) {
  const { code } = await params;
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10">
      <RequireLogin title="Your reservation" message="Log in to see this reservation."><TripPage code={code} /></RequireLogin>
    </main>
  );
}
