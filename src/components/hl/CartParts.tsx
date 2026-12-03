import { formatCents } from "@/catalog/final-price";
import type { CartTotals } from "@/cart/totals";
import { Text } from "@/components/ui/Text";
import { cartWords } from "@/content/cart";
import { bookingTerms, refundLine } from "@/content/terms";

/** The cart's money rows: materials, workshop fees, sales tax, then the total. Server- and client-safe. */
export function CartTotalsList({ totals, currency, className = "" }: { totals: Pick<CartTotals, "materialsCents" | "feesCents" | "taxCents" | "totalCents">; currency: string; className?: string }) {
  const row = "flex items-baseline justify-between gap-x-4 border-b border-hairline py-2.5 text-list";
  const rows = [
    { key: "materials", label: cartWords.totals.materials, cents: totals.materialsCents },
    { key: "fees", label: cartWords.totals.fees, cents: totals.feesCents },
    { key: "tax", label: cartWords.totals.tax, cents: totals.taxCents },
  ];
  return (
    <dl className={`border-t border-hairline ${className}`}>
      {rows.map((entry) => (
        <div key={entry.key} className={row}>
          <dt className="text-ink-2">{entry.label}</dt>
          <dd className="font-ui tabular-nums">{formatCents(entry.cents, currency)}</dd>
        </div>
      ))}
      <div className={`${row} font-bold`}>
        <dt>{cartWords.totals.total}</dt>
        <dd className="font-ui text-h3 tabular-nums">{formatCents(totals.totalCents, currency)}</dd>
      </div>
    </dl>
  );
}

/** The booking terms and the refund line, as plain copy. */
export function BookingTerms({ className = "mt-3 space-y-2 text-small text-ink-2" }: { className?: string }) {
  return (
    <div className={className}>
      <p>
        <Text>{bookingTerms}</Text>
      </p>
      <p>
        <Text>{refundLine}</Text>
      </p>
    </div>
  );
}
