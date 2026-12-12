import type { Metadata } from "next";
import { CreateWizard } from "@/components/hosting/CreateWizard";

export const metadata: Metadata = { title: "Create a listing" };

/** Outside the tabs layout, so the wizard gets the full screen. */
export default async function CreateListingPage({ params }: PageProps<"/hosting/create/[id]">) {
  const { id } = await params;
  return <CreateWizard id={Number(id)} />;
}
