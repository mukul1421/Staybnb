"use client";

import { useMoney } from "@/hooks/useMoney";
import { plural } from "@/lib/format";
import type { Price } from "@/lib/types";

/** The itemised price. Taxes appear only at checkout and on receipts. */
export function PriceLines({ price, withTaxes = false }: { price: Price; withTaxes?: boolean }) {
  const money = useMoney();
  const lines: [string, number][] = [
    [`${money(price.average_nightly)} x ${plural(price.nights, "night")}`, price.nightly_subtotal],
    [price.discount_label, -price.discount],
    ["Cleaning fee", price.cleaning_fee],
    ["Extra guest fee", price.extra_guest_fee],
    ["Pet fee", price.pet_fee],
    ["Staybnb service fee", price.service_fee],
    ["Taxes", withTaxes ? price.taxes : 0],
  ];
  return (
    <dl className="space-y-3">
      {lines.filter(([, amount]) => amount !== 0).map(([label, amount]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt>{label}</dt>
          <dd className={amount < 0 ? "text-success" : ""}>{amount < 0 ? `−${money(-amount)}` : money(amount)}</dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-hair pt-4 font-semibold">
        <dt>{withTaxes ? "Total" : "Total before taxes"}</dt>
        <dd>{money(withTaxes ? price.total : price.total_before_taxes)}</dd>
      </div>
    </dl>
  );
}
