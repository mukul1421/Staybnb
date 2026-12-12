import { POLICY_TEXT } from "@/lib/format";

interface Section {
  heading: string;
  text: string[];
}

interface Article {
  title: string;
  intro: string;
  sections: Section[];
}

/** Help and policy pages at /help/<key>. They describe what this app really does. */
export const ARTICLES = {
  booking: {
    title: "Booking a stay",
    intro: "How to find a place and reserve it.",
    sections: [
      { heading: "Find a place", text: ["Search by place, dates and guests, then narrow the results with filters or the map. Save the ones you like to a wishlist."] },
      { heading: "Instant Book and requests", text: ["Instant Book homes are confirmed as soon as you check out.", "For other homes you send a request. The host has 24 hours to answer, and you're only charged if they accept."] },
      { heading: "Prices", text: ["The total is the nightly rates, any weekly or monthly discount, the cleaning fee, a service fee and taxes. You see every line before you confirm."] },
    ],
  },
  cancellation: {
    title: "Cancellation options",
    intro: "Each host picks one of these policies. You'll see the exact refund before you cancel.",
    sections: Object.values(POLICY_TEXT).map(({ name, rules }) => ({ heading: name, text: rules })),
  },
  payments: {
    title: "Payments",
    intro: "Staybnb is a demo, so no money ever moves.",
    sections: [
      { heading: "Use a test card", text: ["Checkout accepts the test number 4242 4242 4242 4242 with any future expiry and any CVV.", "Never enter a real card. Only the last four digits are kept."] },
      { heading: "Refunds and payouts", text: ["Refunds and host earnings are worked out by the real rules, but they're only recorded, not paid."] },
    ],
  },
  messages: {
    title: "Contacting your host",
    intro: "Every conversation lives in Messages.",
    sections: [
      { heading: "Before you book", text: ["Open a listing, scroll to the host and choose Message host."] },
      { heading: "After you book", text: ["Open the trip and choose Message host. Hosts can write to you from their reservations too."] },
      { heading: "Keep it on Staybnb", text: ["Don't share card details or passwords in a message."] },
    ],
  },
  reviews: {
    title: "Reviews",
    intro: "Reviews only come from people with a completed stay.",
    sections: [
      { heading: "Writing one", text: ["You can review a stay for 14 days after checkout. Reviews stay hidden until both sides have written theirs or the 14 days are over."] },
      { heading: "Answering one", text: ["Hosts can reply in public to any review of their place."] },
    ],
  },
  hosting: {
    title: "Hosting your home",
    intro: "From empty listing to first guest.",
    sections: [
      { heading: "Create a listing", text: ["Describe the place, add at least five photos, set a price and publish. Your draft is saved as you go."] },
      { heading: "Manage your calendar", text: ["Block dates or change the price of single nights from the calendar. Booked nights are closed automatically."] },
      { heading: "What you earn", text: ["You receive the nightly total and cleaning fee, minus a 3% host fee."] },
      { heading: "Becoming a Superhost", text: ["Your progress is in the hosting Menu. It looks at your last year of stays, ratings, response rate and cancellations."] },
    ],
  },
  safety: {
    title: "Reporting a problem",
    intro: "Tell us when a listing isn't right.",
    sections: [
      { heading: "Report a listing", text: ["Every listing has a Report this listing link under the price. Pick the reason that fits best."] },
      { heading: "In an emergency", text: ["Staybnb is a demo and has no support team. If you're ever in danger, call your local emergency number."] },
    ],
  },
  accessibility: {
    title: "Accessibility",
    intro: "Staybnb should work for everyone.",
    sections: [
      { heading: "Using the site", text: ["Pages work with a keyboard and a screen reader, and animation is reduced if your device asks for it. There's a dark mode in the menu and the footer."] },
      { heading: "Finding a place", text: ["Check each listing's amenities, and message the host about anything you need before you book."] },
    ],
  },
  privacy: {
    title: "Privacy",
    intro: "What this demo stores, and why.",
    sections: [
      { heading: "What we keep", text: ["Your name, email address and profile, plus the bookings, messages, reviews and wishlists you create.", "Card numbers are never stored, apart from the last four digits."] },
      { heading: "Signing in", text: ["If you use Google, GitHub or a password, Supabase checks who you are and tells us your name, email address and picture. We never see your password."] },
      { heading: "Cookies", text: ["One cookie keeps you logged in. Your currency and colour theme are saved in your browser. There are no advertising or tracking cookies."] },
    ],
  },
  terms: {
    title: "Terms",
    intro: "Staybnb is a student project, not a real business.",
    sections: [
      { heading: "Nothing here is real", text: ["The homes, hosts and reviews are invented, and a booking doesn't entitle you to stay anywhere."] },
      { heading: "Please be kind", text: ["Don't upload anything illegal, harmful or private. The demo's data may be reset at any time."] },
      { heading: "Not Airbnb", text: ["This project is inspired by Airbnb. It isn't affiliated with or endorsed by Airbnb, Inc."] },
    ],
  },
} satisfies Record<string, Article>;

export type Topic = keyof typeof ARTICLES;

export const isTopic = (value: string): value is Topic => Object.hasOwn(ARTICLES, value);
