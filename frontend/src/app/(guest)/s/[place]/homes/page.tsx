import type { Metadata } from "next";
import { SearchResults } from "@/components/search/SearchResults";
import { fromSlug } from "@/lib/search";

type Props = PageProps<"/s/[place]/homes">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { place } = await params;
  return { title: `Homes in ${fromSlug(place) || "anywhere"}` };
}

export default async function SearchPage({ params }: Props) {
  const { place } = await params;
  return <SearchResults slug={place} />;
}
