import type { Metadata } from "next";
import { Notifications } from "@/components/layout/Notifications";
import { RequireLogin } from "@/components/layout/RequireLogin";

export const metadata: Metadata = { title: "Notifications" };

export default function NotificationsPage() {
  return (
    <main className="mx-auto max-w-[1280px] px-6 py-10">
      <RequireLogin title="Notifications" message="Log in to see your booking updates."><Notifications /></RequireLogin>
    </main>
  );
}
