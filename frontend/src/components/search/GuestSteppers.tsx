import { Stepper } from "@/components/ui/Stepper";
import type { Guests } from "@/lib/search";

interface GuestSteppersProps {
  guests: Guests;
  onChange: (guests: Guests) => void;
  /** Adults + children. Infants and pets don't count. */
  maxGuests?: number;
  petsAllowed?: boolean;
  minAdults?: number;
}

export function GuestSteppers({ guests, onChange, maxGuests = 16, petsAllowed = true, minAdults = 0 }: GuestSteppersProps) {
  const { adults, children, infants, pets } = guests;
  const spare = maxGuests - adults - children;
  const set = (change: Partial<Guests>) => {
    const next = { ...guests, ...change };
    // Anyone else needs an adult with them.
    if (next.adults === 0 && next.children + next.infants + next.pets > 0) next.adults = 1;
    if (next.adults + next.children <= maxGuests) onChange(next);
  };
  const hasDependants = children + infants + pets > 0;
  return (
    <div className="divide-y divide-hair">
      <Stepper label="Adults" hint="Ages 13 or above" value={adults} min={Math.max(minAdults, hasDependants ? 1 : 0)} max={adults + spare} onChange={(value) => set({ adults: value })} />
      <Stepper label="Children" hint="Ages 2–12" value={children} max={children + spare} onChange={(value) => set({ children: value })} />
      <Stepper label="Infants" hint="Under 2" value={infants} max={5} onChange={(value) => set({ infants: value })} />
      <Stepper label="Pets" hint={petsAllowed ? "Service animals are always welcome" : "This host doesn't allow pets"} value={pets} max={petsAllowed ? 5 : 0} onChange={(value) => set({ pets: value })} />
    </div>
  );
}
