import { Inspiration } from "@/components/home/Inspiration";
import { ListingRow } from "@/components/home/ListingRow";

const ROWS = [
  { title: "Guest favourite homes in Goa", subtitle: "Guests often rate these homes highly", location: "Goa, India" },
  { title: "Popular homes in Manali", location: "Manali, India" },
  { title: "Stay in Chandigarh", location: "Chandigarh, India" },
  { title: "Homes guests love in Jaipur", location: "Jaipur, India" },
  { title: "Lakeside stays in Udaipur", location: "Udaipur, India" },
  { title: "Popular homes in Mumbai", location: "Mumbai, India" },
  { title: "Check out homes in Bengaluru", location: "Bengaluru, India" },
  { title: "Riverside homes in Rishikesh", location: "Rishikesh, India" },
];

export default function HomePage() {
  return (
    <main className="mx-auto max-w-[1760px] px-6 pb-8 lg:px-20">
      <h1 className="sr-only">Find a place to stay</h1>
      {ROWS.map((row) => <ListingRow key={row.location} {...row} />)}
      <Inspiration />
    </main>
  );
}
