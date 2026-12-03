"use client";

import { useId, type Ref } from "react";
import { bookingWords } from "@/content/booking";
import type { PayChoice } from "@/lib/booking-flow";
import { ErrorLine, inputClass, labelClass } from "../form/controls";

const words = bookingWords.cart;

type Props = {
  /** What may be paid now, already worded: "Workshop fees only $498.00" is built here from these. */
  money: (cents: number) => string;
  range: { minCents: number; maxCents: number };
  /** The whole amount is due now: only "Pay in full" is offered, with the reason. */
  full: boolean;
  choice: PayChoice;
  onChoice: (choice: PayChoice) => void;
  amountText: string;
  onAmountText: (text: string) => void;
  onAmountBlur: () => void;
  /** The words of the problem with the typed amount, or null. */
  problem: string | null;
  /** "Tuesday, December 1": the balance's due date, or null. */
  dueText: string | null;
  /** Something is still owed after what is paid now: only then does the page say when the balance is due. */
  balance: boolean;
  /** The notice that the amounts changed under the visitor (the Worker's answer), or null. */
  notice: string | null;
  inputRef: Ref<HTMLInputElement>;
  legendRef: Ref<HTMLLegendElement>;
};

const optionClass = (on: boolean) =>
  `flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-card border px-4 py-3 font-ui text-label font-semibold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-rust ${
    on ? "border-ink bg-ink text-silver" : "border-ink-2 text-ink"
  }`;

/**
 * How much to pay now: "Workshop fees only $X", "Pay in full $Y" or "Another amount" (any amount between, typed as dollars and
 * cents), as one native radio group with a legend. Once the balance would be due already (the first session is under 3 days
 * away) only the full amount is offered, and the page says why; otherwise it says when the balance is due.
 */
export function PaymentChoice({ money, range, full, choice, onChoice, amountText, onAmountText, onAmountBlur, problem, dueText, balance, notice, inputRef, legendRef }: Props) {
  const name = useId();
  const amountId = `${name}-amount`;
  const hintId = `${amountId}-hint`;
  const errorId = `${amountId}-error`;
  const options: { id: PayChoice; label: string }[] = full
    ? [{ id: "full", label: words.full(money(range.maxCents)) }]
    : range.minCents >= range.maxCents
      ? [{ id: "full", label: words.full(money(range.maxCents)) }]
      : [
          { id: "fees", label: words.feesOnly(money(range.minCents)) },
          { id: "full", label: words.full(money(range.maxCents)) },
          { id: "other", label: words.another },
        ];
  const selected = options.some((option) => option.id === choice) ? choice : "full";
  // A certificate that covers everything leaves nothing to choose: one line says so, with no balance.
  const covered = range.maxCents === 0;
  return (
    <fieldset>
      <legend ref={legendRef} tabIndex={-1} className="font-ui text-item font-bold">
        {words.paymentLegend}
      </legend>
      <div role="status">{notice ? <p className="mt-3 rounded-card bg-tint p-3 text-label text-ink">{notice}</p> : null}</div>
      {covered ? (
        <p className="mt-3 text-body">{words.giftCovers}</p>
      ) : (
        <div className="mt-3 space-y-3">
          {options.map((option) => (
            <label key={option.id} className="relative flex">
              <input type="radio" name={name} value={option.id} checked={selected === option.id} onChange={() => onChoice(option.id)} className="peer sr-only" />
              <span className={optionClass(selected === option.id)}>{option.label}</span>
            </label>
          ))}
        </div>
      )}
      {!covered && selected === "other" && !full ? (
        <div className="mt-4">
          <label htmlFor={amountId} className={labelClass}>
            {words.amountLabel}
          </label>
          <input
            ref={inputRef}
            id={amountId}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={amountText}
            onChange={(event) => onAmountText(event.target.value)}
            onBlur={onAmountBlur}
            aria-invalid={problem ? "true" : undefined}
            aria-describedby={problem ? `${hintId} ${errorId}` : hintId}
            className={`${inputClass} max-w-56`}
          />
          <p id={hintId} className="mt-2 text-small text-ink-2">
            {words.amountHint(money(range.minCents), money(range.maxCents))}
          </p>
          {/* One line is kept free, so the error that appears when the field loses focus does not move the button the visitor is reaching for. */}
          <div className="min-h-8">
            <ErrorLine id={errorId} message={problem ?? undefined} />
          </div>
        </div>
      ) : null}
      {full && !covered ? <p className="mt-4 text-list text-ink-2">{words.fullRequired}</p> : !covered && balance && dueText !== null ? <p className="mt-4 text-list text-ink-2">{words.balanceDue(dueText)}</p> : null}
    </fieldset>
  );
}
