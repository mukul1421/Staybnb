import { ComingSoon } from "@/components/layout/ComingSoon";

export default async function ComingSoonPage({ searchParams }: PageProps<"/coming-soon">) {
  const { feature } = await searchParams;
  return <ComingSoon feature={typeof feature === "string" ? feature.slice(0, 60) : "Coming soon"} />;
}
