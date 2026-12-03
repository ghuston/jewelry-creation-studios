import type { Itemized } from "@/catalog/final-price";
import { formatCents } from "@/catalog/final-price";
import { catalogWords } from "@/content/catalog";

/**
 * The four rows of a piece's final price: materials (named by the chosen choices), the workshop fee, sales tax on
 * materials and the total. Amounts sit on the right. With `live` the Total row is the one polite live region, so a screen
 * reader hears the new total when a choice changes and the other rows stay quiet. Server- and client-safe (no state).
 */
export function ItemizedPrice({ result, currency, live = false, className = "" }: { result: Itemized; currency: string; live?: boolean; className?: string }) {
  const words = catalogWords.price;
  const rows = [
    { key: "materials", label: words.materials(result.choices.map((choice) => choice.label)), cents: result.materialsCents },
    { key: "fee", label: words.fee, cents: result.feeCents },
    { key: "tax", label: words.tax(result.taxRate), cents: result.taxCents },
  ];
  const row = "flex items-baseline justify-between gap-x-4 border-b border-hairline py-2.5 text-list";
  return (
    <dl className={`border-t border-hairline ${className}`}>
      {rows.map((entry) => (
        <div key={entry.key} className={row}>
          <dt className="text-ink-2">{entry.label}</dt>
          <dd className="font-ui tabular-nums">{formatCents(entry.cents, currency)}</dd>
        </div>
      ))}
      <div className={`${row} font-bold`} {...(live ? { "aria-live": "polite" as const, "aria-atomic": true } : {})}>
        <dt>{words.total}</dt>
        <dd className="font-ui text-h3 tabular-nums">{formatCents(result.totalCents, currency)}</dd>
      </div>
    </dl>
  );
}
