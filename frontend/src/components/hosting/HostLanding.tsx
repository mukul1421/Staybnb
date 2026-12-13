"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CalendarIcon, CheckIcon, ChevronDown, HomeIcon, LogoMark, TagIcon } from "@/components/icons";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/Button";
import { useStartHosting, useUser } from "@/hooks/useAuth";
import { useUi } from "@/stores/ui";
import { EarningsEstimate } from "./EarningsEstimate";
import { PhonePreviews } from "./PhonePreviews";

const REASONS = [
  { Icon: HomeIcon, title: "It's simple", text: "Answer a few questions, add photos and publish. Your draft is saved at every step." },
  { Icon: TagIcon, title: "It's yours to price", text: "Listing is free. Set your own nightly price and change it for any date." },
  { Icon: CalendarIcon, title: "You're in control", text: "Choose your dates, your rules, and whether you approve each guest first." },
];

const INCLUDED = [
  "Booked dates close automatically, so nobody can double-book",
  "24 hours to accept or decline each request",
  "Messages with guests before, during and after their stay",
  "Two-way reviews, hidden until both sides have written theirs",
  "Earnings and Superhost progress in one place",
];

const QUESTIONS = [
  { question: "What does it cost?", answer: "Creating a listing is free. When you get a booking, 3% of what you charge is kept as a host fee." },
  { question: "Is my place right for Staybnb?", answer: "Probably. Guests book whole homes, private rooms, cabins, tents and more. You need five photos, a description and an address to publish." },
  { question: "Do I have to host all the time?", answer: "No. Block any dates you like on your calendar, or unlist your place and bring it back later." },
  { question: "Can I choose who stays?", answer: "Yes. Turn off Instant Book and every guest sends a request first. You can message them before you decide." },
  { question: "What if I need to cancel?", answer: "You can, and the guest gets a full refund. Cancelling often counts against Superhost status, so keep your calendar up to date." },
];

/** What visitors see at /hosting until they become a host. */
export function HostLanding() {
  const { user } = useUser();
  const openLogin = useUi((state) => state.openLogin);
  const { start, isStarting } = useStartHosting();
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-hair bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-[1280px] items-center justify-between px-6">
          <Link href="/" aria-label="Staybnb home" className="text-rausch"><LogoMark /></Link>
          <div className="flex items-center gap-2">
            {!user && <button type="button" onClick={() => openLogin()} className="rounded-full px-4 py-3 text-sm font-medium hover:bg-soft">Log in</button>}
            <Button onClick={start} loading={isStarting} className="rounded-full!">Get started</Button>
          </div>
        </div>
      </header>

      <main>
        <EarningsEstimate />

        <Band title="Why host on Staybnb">
          <ul className="grid gap-10 md:grid-cols-3">
            {REASONS.map(({ Icon, title, text }) => (
              <li key={title} className="reveal mx-auto max-w-64 text-center">
                <span className="mx-auto mb-6 grid size-20 place-items-center rounded-2xl bg-soft"><Icon width={36} height={36} /></span>
                <h3 className="mb-2 text-2xl font-semibold">{title}</h3>
                <p className="text-muted">{text}</p>
              </li>
            ))}
          </ul>
        </Band>

        <Band title="Everything you need to host">
          <ul className="mx-auto max-w-xl divide-y divide-line">
            {INCLUDED.map((text) => (
              <li key={text} className="reveal flex items-center justify-between gap-6 py-6">
                {text}<CheckIcon width={22} height={22} className="shrink-0 text-success" />
              </li>
            ))}
          </ul>
        </Band>

        <Band title="Your place, at its best"><PhonePreviews /></Band>

        <section className="bg-soft">
          <Band title="Your questions, answered">
            <div className="mx-auto max-w-2xl divide-y divide-line border-y border-line">
              {QUESTIONS.map(({ question, answer }) => (
                <details key={question} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-center justify-between text-lg font-medium">
                    {question}<ChevronDown width={16} height={16} className="transition-transform duration-300 group-open:rotate-180" />
                  </summary>
                  <p className="animate-fade pt-3 text-muted">{answer}</p>
                </details>
              ))}
            </div>
            <div className="mt-12 text-center">
              <h3 className="mb-5 text-2xl font-semibold">Ready when you are</h3>
              <Button look="dark" onClick={start} loading={isStarting} className="rounded-full! px-10!">Get started</Button>
            </div>
          </Band>
        </section>
      </main>
      <div className="-mt-12"><Footer /></div>
    </>
  );
}

const Band = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mx-auto max-w-[1080px] px-6 py-20">
    <h2 className="reveal mx-auto mb-14 max-w-xl text-center text-4xl leading-tight font-bold tracking-tight md:text-[56px]">{title}</h2>
    {children}
  </section>
);
