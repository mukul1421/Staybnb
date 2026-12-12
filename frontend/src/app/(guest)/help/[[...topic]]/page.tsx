import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ARTICLES, isTopic } from "@/components/help/articles";

type Props = PageProps<"/help/[[...topic]]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const key = (await params).topic?.[0];
  return { title: key && isTopic(key) ? ARTICLES[key].title : "Help Centre" };
}

/** /help lists the articles; /help/<topic> shows one. */
export default async function HelpPage({ params }: Props) {
  const key = (await params).topic?.[0];
  if (!key) return <HelpHome />;
  if (!isTopic(key)) notFound();
  const { title, intro, sections } = ARTICLES[key];
  return (
    <main className="mx-auto max-w-2xl px-6 py-12">
      <Link href="/help" className="text-sm font-medium underline">Help Centre</Link>
      <h1 className="mt-4 text-[32px] font-semibold">{title}</h1>
      <p className="mt-2 text-lg text-muted">{intro}</p>
      {sections.map(({ heading, text }) => (
        <section key={heading} className="mt-8">
          <h2 className="mb-2 text-xl font-semibold">{heading}</h2>
          {text.map((line) => <p key={line} className="mb-2">{line}</p>)}
        </section>
      ))}
    </main>
  );
}

function HelpHome() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <h1 className="mb-8 text-[32px] font-semibold">How can we help?</h1>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(ARTICLES).map(([key, { title, intro }]) => (
          <li key={key}>
            <Link href={`/help/${key}`} className="block h-full rounded-2xl border border-line p-6 hover:border-ink">
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-muted">{intro}</p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
