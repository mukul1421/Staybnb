"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { RangeCalendar } from "@/components/calendar/RangeCalendar";
import { CloseIcon, SearchIcon } from "@/components/icons";
import { Popover } from "@/components/ui/Popover";
import { dateRange, guestSummary } from "@/lib/format";
import { EMPTY_SEARCH, searchHref, type StaySearch } from "@/lib/search";
import { GuestSteppers } from "./GuestSteppers";
import { WherePanel } from "./WherePanel";

const PANELS = ["where", "when", "who"] as const;
type Panel = (typeof PANELS)[number];

const FLEX_OPTIONS = [0, 1, 2, 3, 7, 14];

export function FlexChips({ value, onChange }: { value: number; onChange: (days: number) => void }) {
  return (
    <div className="mt-6 flex gap-2 overflow-x-auto no-scrollbar">
      {FLEX_OPTIONS.map((days) => (
        <button key={days} type="button" aria-pressed={value === days} onClick={() => onChange(days)}
          className={`shrink-0 rounded-full border px-4 py-2 text-xs ${value === days ? "border-ink ring-1 ring-ink" : "border-line hover:border-ink"}`}>
          {days === 0 ? "Exact dates" : `± ${days} day${days > 1 ? "s" : ""}`}
        </button>
      ))}
    </div>
  );
}

interface SearchBarProps {
  initial: StaySearch;
  initialPanel?: Panel | null;
  onSearch?: () => void;
}

/** The large three-part desktop bar. Edits stay local until Search is pressed. */
export function SearchBar({ initial, initialPanel = null, onSearch }: SearchBarProps) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [panel, setPanel] = useState<Panel | null>(initialPanel);
  const update = (change: Partial<StaySearch>) => setDraft((current) => ({ ...current, ...change }));
  const hasGuests = draft.adults + draft.children > 0;

  const submit = () => {
    setPanel(null);
    // A lone check-in date can't be searched, so it's dropped.
    router.push(searchHref(draft.checkout ? draft : { ...draft, checkin: null }));
    onSearch?.();
  };

  const segment = (name: Panel) =>
    `group relative flex h-full items-center rounded-full text-left transition ${
      panel === name ? "" : panel ? "hover:bg-line" : "hover:bg-hair"
    } ${name !== "where" && !panel ? "before:absolute before:left-0 before:h-8 before:w-px before:bg-line hover:before:hidden" : ""}`;

  const clearButton = (label: string, onClear: () => void) => (
    <button type="button" aria-label={`Clear ${label}`} onClick={onClear} className="absolute right-3 grid size-6 place-items-center rounded-full hover:bg-hair">
      <CloseIcon width={12} height={12} />
    </button>
  );

  return (
    <form
      role="search"
      onSubmit={(event) => { event.preventDefault(); submit(); }}
      className={`relative mx-auto grid h-[66px] w-full max-w-[850px] grid-cols-[1.1fr_1.1fr_1.1fr] rounded-full border border-line shadow-pill transition-colors ${panel ? "bg-hair" : "bg-surface"}`}
    >
      {/* The white highlight slides between the three equal parts. */}
      <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1/3 rounded-full bg-surface shadow-pill transition duration-300 ease-glide"
        style={{ transform: `translateX(${100 * PANELS.indexOf(panel ?? "where")}%)`, opacity: panel ? 1 : 0 }} />
      <div className={segment("where")}>
        <label className="block h-full w-full cursor-pointer px-8 py-3.5">
          <span className="block text-xs font-medium">Where</span>
          <input
            value={draft.location}
            placeholder="Search destinations"
            autoComplete="off"
            onFocus={() => setPanel("where")}
            onChange={(event) => update({ location: event.target.value })}
            className="w-full truncate bg-transparent pr-4 text-sm outline-none placeholder:text-muted"
          />
        </label>
        {panel === "where" && draft.location && clearButton("destination", () => update({ location: "" }))}
      </div>

      <div className={segment("when")}>
        <button type="button" aria-expanded={panel === "when"} onClick={() => setPanel(panel === "when" ? null : "when")} className="h-full w-full rounded-full px-8 text-left">
          <span className="block text-xs font-medium">When</span>
          <span className={`block truncate text-sm ${draft.checkin ? "font-medium" : "text-muted"}`}>
            {draft.checkin && draft.checkout ? `${dateRange(draft.checkin, draft.checkout)}${draft.flex_days ? ` (± ${draft.flex_days})` : ""}` : "Add dates"}
          </span>
        </button>
        {panel === "when" && draft.checkin && clearButton("dates", () => update({ checkin: null, checkout: null, flex_days: 0 }))}
      </div>

      <div className={segment("who")}>
        <button type="button" aria-expanded={panel === "who"} onClick={() => setPanel(panel === "who" ? null : "who")} className="h-full w-full rounded-full pr-28 pl-8 text-left">
          <span className="block text-xs font-medium">Who</span>
          <span className={`block truncate text-sm ${hasGuests ? "font-medium" : "text-muted"}`}>{hasGuests ? guestSummary(draft) : "Add guests"}</span>
        </button>
        <button type="submit" aria-label="Search" className={`absolute right-2 flex h-12 items-center justify-center gap-2 rounded-full bg-rausch font-semibold text-white transition-all hover:bg-rausch-deep ${panel ? "px-5" : "w-12"}`}>
          <SearchIcon width={17} height={17} />
          {panel && <span>Search</span>}
        </button>
      </div>

      {panel === "where" && (
        <Popover onClose={() => setPanel(null)} className="top-[78px] left-0 max-h-[60vh] w-[420px] overflow-y-auto p-4 py-6">
          <WherePanel text={draft.location.split(",")[0]} onPick={(location) => { update({ location }); setPanel("when"); }} />
        </Popover>
      )}
      {panel === "when" && (
        <Popover onClose={() => setPanel(null)} className="top-[78px] right-0 left-0 p-8">
          <RangeCalendar
            checkin={draft.checkin}
            checkout={draft.checkout}
            onChange={(dates) => { update(dates); if (dates.checkout) setPanel("who"); }}
          />
          <FlexChips value={draft.flex_days} onChange={(flex_days) => update({ flex_days })} />
        </Popover>
      )}
      {panel === "who" && (
        <Popover onClose={() => setPanel(null)} className="top-[78px] right-0 w-[400px] px-8 py-4">
          <GuestSteppers guests={draft} onChange={update} />
        </Popover>
      )}
    </form>
  );
}

/** Full-screen search for phones: the same three panels, stacked. */
export function MobileSearch({ initial, onClose }: { initial: StaySearch; onClose: () => void }) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [panel, setPanel] = useState<Panel>("where");
  const update = (change: Partial<StaySearch>) => setDraft((current) => ({ ...current, ...change }));

  const summaries: Record<Panel, string> = {
    where: draft.location || "Anywhere",
    when: draft.checkin && draft.checkout ? dateRange(draft.checkin, draft.checkout) : "Add dates",
    who: draft.adults ? guestSummary(draft) : "Add guests",
  };
  const titles: Record<Panel, string> = { where: "Where to?", when: "When's your trip?", who: "Who's coming?" };

  const content: Record<Panel, React.ReactNode> = {
    where: (
      <>
        <input value={draft.location} onChange={(event) => update({ location: event.target.value })} placeholder="Search destinations" aria-label="Destination"
          className="mb-4 w-full rounded-xl border border-edge px-4 py-4" />
        <WherePanel text={draft.location.split(",")[0]} onPick={(location) => { update({ location }); setPanel("when"); }} />
      </>
    ),
    when: (
      <>
        <RangeCalendar months={1} checkin={draft.checkin} checkout={draft.checkout} onChange={(dates) => { update(dates); if (dates.checkout) setPanel("who"); }} />
        <FlexChips value={draft.flex_days} onChange={(flex_days) => update({ flex_days })} />
      </>
    ),
    who: <GuestSteppers guests={draft} onChange={update} />,
  };

  return (
    <div role="dialog" aria-modal="true" aria-label="Search" className="fixed inset-0 z-50 flex animate-rise flex-col bg-soft md:hidden">
      <div className="p-4">
        <button type="button" aria-label="Close search" onClick={onClose} className="grid size-9 place-items-center rounded-full border border-line bg-surface">
          <CloseIcon width={16} height={16} />
        </button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
        {PANELS.map((name) =>
          panel === name ? (
            <section key={name} className="rounded-3xl bg-surface p-6 shadow-card">
              <h2 className="mb-4 text-2xl font-semibold">{titles[name]}</h2>
              {content[name]}
            </section>
          ) : (
            <button key={name} type="button" onClick={() => setPanel(name)} className="flex w-full justify-between rounded-2xl bg-surface p-5 text-sm shadow-pill">
              <span className="text-muted capitalize">{name}</span>
              <span className="font-semibold">{summaries[name]}</span>
            </button>
          ),
        )}
      </div>
      <div className="flex items-center justify-between border-t border-hair bg-surface px-6 py-3">
        <button type="button" className="font-semibold underline" onClick={() => { setDraft(EMPTY_SEARCH); setPanel("where"); }}>Clear all</button>
        <button type="button" className="cta flex items-center gap-2 rounded-xl px-6 py-3 font-medium duration-250 active:scale-96 text-white"
          onClick={() => { router.push(searchHref(draft.checkout ? draft : { ...draft, checkin: null })); onClose(); }}>
          <SearchIcon width={17} height={17} /> Search
        </button>
      </div>
    </div>
  );
}
