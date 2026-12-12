import type { ReactNode } from "react";
import { HostShell } from "@/components/hosting/HostShell";

export default function HostingLayout({ children }: { children: ReactNode }) {
  return <HostShell>{children}</HostShell>;
}
