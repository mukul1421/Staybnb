import type { Metadata } from "next";
import { Inbox } from "@/components/messages/Inbox";

export const metadata: Metadata = { title: "Messages" };

export default async function HostMessagesPage({ params }: PageProps<"/hosting/messages/[[...id]]">) {
  const { id } = await params;
  return <Inbox role="host" openId={id ? Number(id[0]) : null} />;
}
