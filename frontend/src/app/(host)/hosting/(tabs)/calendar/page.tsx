import type { Metadata } from "next";
import { HostCalendar } from "@/components/hosting/HostCalendar";

export const metadata: Metadata = { title: "Calendar" };

export default function Page() {
  return <HostCalendar />;
}
