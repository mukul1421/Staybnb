"use client";

import Link from "next/link";
import { useState } from "react";
import { EMPTY_SEARCH, searchHref } from "@/lib/search";

/** Tab → [place, what to look for there]. */
const TABS: Record<string, [string, string][]> = {
  Popular: [
    ["Goa, India", "Villas and flats"], ["Manali, India", "Cabins and chalets"], ["Jaipur, India", "Heritage homes"],
    ["Udaipur, India", "Lake views"], ["Mumbai, India", "City flats"], ["Bengaluru, India", "Work-friendly stays"],
    ["Rishikesh, India", "Riverside homes"], ["Chandigarh, India", "Family homes"], ["Lisbon, Portugal", "Flats with a view"],
    ["New York, United States", "Lofts and studios"],
  ],
  Beach: [["Goa, India", "Beach houses"], ["Mumbai, India", "Sea-facing flats"], ["Lisbon, Portugal", "Coastal stays"]],
  Mountains: [["Manali, India", "Mountain cabins"], ["Rishikesh, India", "Foothill retreats"]],
  "Arts & culture": [
    ["Jaipur, India", "Old city stays"], ["Udaipur, India", "Palace quarter homes"],
    ["Lisbon, Portugal", "Historic centre flats"], ["New York, United States", "Near the museums"],
  ],
};

/** "Inspiration for future getaways": quick links into search, by theme. */
export function Inspiration() {
  const [tab, setTab] = useState("Popular");
  return (
    <section className="reveal mt-16 border-t border-hair pt-10">
      <h2 className="mb-4 text-[22px] font-semibold">Inspiration for future getaways</h2>
      <div role="tablist" aria-label="Themes" className="mb-8 flex gap-8 overflow-x-auto border-b border-line text-sm no-scrollbar">
        {Object.keys(TABS).map((name) => (
          <button key={name} type="button" role="tab" aria-selected={tab === name} onClick={() => setTab(name)}
            className={`underline-tab shrink-0 pb-3 font-medium ${tab === name ? "" : "text-muted hover:text-ink"}`}>
            {name}
          </button>
        ))}
      </div>
      <ul key={tab} className="grid animate-fade grid-cols-2 gap-x-4 gap-y-7 text-sm sm:grid-cols-3 lg:grid-cols-6">
        {TABS[tab].map(([location, text]) => (
          <li key={location}>
            <Link href={searchHref({ ...EMPTY_SEARCH, location })} className="block">
              <span className="block font-medium">{location.split(",")[0]}</span>
              <span className="text-muted">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
