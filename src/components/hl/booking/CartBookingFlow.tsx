"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type ReactNode, type SyntheticEvent } from "react";
import { CHECKOUT_PATH, FREE_SUMMARY_KEY, FREE_THANKS_PATH, GIFT_FIELD, RELEASE_PATH, RESUME_KEY, type CheckoutAnswer, type CheckoutRequest, type ReleaseRequest } from "@/booking/api";
import type { CartServices } from "@/booking/schema";
import { findService } from "@/booking/validate";
import { formatLocal } from "@/booking/zone";
import type { BookingFlowProps } from "@/blocks/library/booking/flow-slot-props";
import { removeBookedRings, subscribeToCart } from "@/cart/browser";
import { balanceDueDate, fullRequired } from "@/cart/payment";
import { cartTotals, paymentRange } from "@/cart/totals";
import type { CartRing } from "@/cart/cart";
import { formatCents } from "@/catalog/final-price";
import { bookingWords as words } from "@/content/booking";
import { honeypot } from "@/content/contact-fields";
import { providers } from "@/content/providers";
import type { FormField } from "@/forms/schema";
import { validateSubmission } from "@/forms/submission";
import { CARD_MINIMUM } from "@/gift-cards/redeem";
import { clearResume, dayName, loadResume, saveResume, type PayChoice, type StorageLike } from "@/lib/booking-flow";
import { dollarsText, judgeAmount, type AmountProblem } from "@/lib/cart-payment";
import { cleanAddress } from "@/lib/clean-address";
import { track } from "@/tracking/track";
import { BookingTerms } from "../CartParts";
import { ringsOf, savedCartText, useCartCatalog } from "../cart-store";
import { errorFor, FieldView, groupFor, Honeypot, labelFor, SubmitButton, type FieldIds } from "../form/controls";
import { TextLink } from "../TextLink";
import { turnstileSiteKey, useTurnstile } from "../useTurnstile";
import { BookingSummary, type SummaryData } from "./BookingSummary";
import { CartSummary } from "./CartSummary";
import { GiftCodeSlot, cartSplit } from "@/components/hl/booking/gift-code-slot";
import type { AppliedGift, GiftProblem } from "./gift-code-types";
import { PartyStepper } from "./PartyStepper";
import { PaymentChoice } from "./PaymentChoice";
import { SessionPicker } from "./SessionPicker";

const cartWords = words.cart;
type SendError = keyof typeof words.errors;

const browserStorage = (kind: "session" | "local"): StorageLike | null => {
  try {
    return kind === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
};

/** The sessions chosen so far, for one service, and whether the whole amount is due now because the first one is near. */
type Chosen = { serviceId: string; starts: number[]; full: boolean };

/** The first session's effect on the balance: due 3 days before it, so the whole amount is due now once that day has come. */
function mustPayInFull(starts: readonly number[], timeZone: string): boolean {
  if (starts.length === 0) return false;
  return fullRequired(balanceDueDate(Math.min(...starts), timeZone), Date.now(), timeZone);
}

const problemWords = (problem: AmountProblem, money: (cents: number) => string, range: { minCents: number; maxCents: number }, minimum: number): string => {
  const w = cartWords.amountProblems;
  return problem === "range" ? w.range(money(range.minCents), money(range.maxCents)) : problem === "cardMinimum" ? w.cardMinimum(money(minimum)) : w[problem];
};

/**
 * The booking flow for a site that books from its cart (/book): the rings and totals, how many people are coming, the sessions
 * the rings need (two when any ring has stones, else one), contact details (an email or a phone number), a gift certificate if
 * the visitor has one, how much to pay now, the terms and one button. It sends choices only: the rings as the cart holds them
 * and `payNow`, the card part in cents. The Worker prices the rings itself and judges `payNow` (never a total or a price from here).
 */
export function CartBookingFlow({ view, cart }: BookingFlowProps & { cart: CartServices }) {
  const { settings, timeZone, form, contact, payName } = view;
  const max = view.cartMax ?? 6;
  const prefix = useId();
  const router = useRouter();
  const text = useSyncExternalStore(subscribeToCart, savedCartText, () => undefined);
  const [restoredRings, setRestoredRings] = useState<CartRing[] | null>(null);
  const storedRings = useMemo(() => ringsOf(text, max), [text, max]);
  const rings = restoredRings ?? storedRings;
  const { loaded, retry } = useCartCatalog(text !== undefined && rings.length > 0);

  const [party, setPartyState] = useState(1);
  const [chosen, setChosen] = useState<Chosen>({ serviceId: "", starts: [], full: false });
  const [refresh, setRefresh] = useState<Record<number, number>>({});
  const [focusIndex, setFocusIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState<{ index: number; text: string } | null>(null);
  const [announce, setAnnounce] = useState("");
  const [cleared, setCleared] = useState<string | null>(null);
  const detailsHeading = useRef<HTMLHeadingElement>(null);
  const focusDetails = useRef(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<SendError | null>(null);
  const [cartChanged, setCartChanged] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [gift, setGift] = useState<AppliedGift | null>(null);
  const [giftProblem, setGiftProblem] = useState<GiftProblem | null>(null);
  const [giftNotice, setGiftNotice] = useState<string | null>(null);
  const [giftFocus, setGiftFocus] = useState(0);
  const [payChoice, setPayChoice] = useState<PayChoice>("fees");
  const [amountText, setAmountText] = useState("");
  const [amountTouched, setAmountTouched] = useState(false);
  const [serverRange, setServerRange] = useState<{ key: string; minCents: number; maxCents: number; full: boolean } | null>(null);
  const [rangeNotice, setRangeNotice] = useState<string | null>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const payLegend = useRef<HTMLLegendElement>(null);
  const [payFocus, setPayFocus] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const restored = useRef<Record<string, string | boolean> | null>(null);
  const { containerRef: turnstileRef, start: startTurnstile, getToken, reset: resetTurnstile, isConfigError: turnstileConfigError } = useTurnstile(providers.turnstileSiteKey, "booking");

  const data = loaded.state === "ready" ? loaded.data : null;
  const totals = data === null ? null : cartTotals(rings, data);
  const currency = data?.pricing.currency ?? "usd";
  const money = (cents: number) => formatCents(cents, currency);
  const cardMinimum = (CARD_MINIMUM as Record<string, number | undefined>)[currency.toLowerCase()] ?? CARD_MINIMUM.usd;
  const ready = data !== null && totals !== null && rings.length > 0 && totals.stale.length === 0 && totals.lines.length > 0;
  const serviceId = ready ? (totals.hasStones ? cart.withStones : cart.withoutStones) : null;
  const service = serviceId === null ? null : findService(settings, serviceId);
  const starts = service !== null && chosen.serviceId === service.id ? chosen.starts : [];
  const count = service?.sessions.length ?? 0;
  const complete = service !== null && starts.length === count && count > 0;

  // Back from the payment page without paying: the choices return and the held times are released.
  useEffect(() => {
    let gone = false;
    queueMicrotask(() => {
      if (gone) return;
      const params = new URLSearchParams(window.location.search);
      if (params.get("checkout") !== "cancelled") return;
      cleanAddress();
      const storage = browserStorage("session");
      const saved = loadResume(storage, RESUME_KEY);
      if (saved !== null && findService(settings, saved.service) !== null) {
        setPartyState(saved.party);
        setChosen({ serviceId: saved.service, starts: saved.starts, full: mustPayInFull(saved.starts, timeZone) });
        restored.current = saved.answers;
        if (saved.cart !== null) setRestoredRings(saved.cart);
        if (saved.payChoice !== null) setPayChoice(saved.payChoice);
        if (saved.payChoice === "other" && saved.payNow !== null) setAmountText(dollarsText(saved.payNow));
        if (saved.sessionId !== null && saved.releaseToken !== null) {
          const release: ReleaseRequest = { sessionId: saved.sessionId, releaseToken: saved.releaseToken };
          void fetch(RELEASE_PATH, { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify(release) }).catch(() => undefined);
        }
        clearResume(storage, RESUME_KEY);
      }
      setCancelled(true);
    });
    return () => {
      gone = true;
    };
  }, [settings, timeZone]);

  // Answers kept across a trip to the payment page go back into the details form once it is drawn.
  useEffect(() => {
    const answers = restored.current;
    const element = formRef.current;
    if (!complete || answers === null || element === null) return;
    restored.current = null;
    for (const [name, value] of Object.entries(answers)) {
      const control = element.elements.namedItem(name);
      if (control instanceof HTMLInputElement && control.type === "checkbox") control.checked = value === true;
      else if (control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement || control instanceof HTMLSelectElement) control.value = typeof value === "string" ? value : "";
    }
  }, [complete]);

  // The last session chosen: focus goes to the details heading, once the form is drawn.
  useEffect(() => {
    if (complete && focusDetails.current) {
      focusDetails.current = false;
      detailsHeading.current?.focus();
    }
  }, [complete]);

  // The payment's amounts changed under the visitor, or their typed amount is not allowed: focus goes to what to fix.
  useEffect(() => {
    if (payFocus === 0) return;
    (amountInput.current ?? payLegend.current)?.focus();
  }, [payFocus]);

  // The browser's back button restores this page from its cache with the button still busy; a token is also used up.
  useEffect(() => {
    const onShow = (event: PageTransitionEvent) => {
      if (!event.persisted) return;
      setSending(false);
      resetTurnstile();
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, [resetTurnstile]);

  /** Clears the live region first so the same words said twice are still read out twice. */
  function say(message: string) {
    setAnnounce("");
    window.setTimeout(() => setAnnounce(message), 60);
  }

  function setParty(value: number) {
    setPartyState(value);
    setChosen({ serviceId: service?.id ?? "", starts: [], full: false });
    setFocusIndex(null);
    setNotice(null);
    if (starts.length > 0) {
      setCleared(words.clearedByParty());
      say(words.clearedByParty());
    } else setCleared(null);
  }

  function pick(index: number, start: number) {
    if (service === null) return;
    const next = [...starts.slice(0, index), start];
    setChosen({ serviceId: service.id, starts: next, full: mustPayInFull(next, timeZone) });
    setFocusIndex(null);
    setNotice(null);
    setSendError(null);
    setCleared(null);
    say(words.chosenAnnounce(formatLocal(start, timeZone), index + 1, count));
    focusDetails.current = index + 1 === count;
  }

  const idsFor = (field: FormField): FieldIds => ({ input: `${prefix}-${field.id}`, help: `${prefix}-${field.id}-help`, error: `${prefix}-${field.id}-error` });

  function showFieldErrors(fields: readonly string[], messages: Record<string, string> = {}) {
    const next: Record<string, string> = {};
    for (const field of form.fields) if (fields.includes(field.id)) next[field.id] = messages[field.id] ?? errorFor(field);
    setErrors(next);
    const first = form.fields.find((field) => next[field.id]);
    if (first) document.getElementById(idsFor(first).input)?.focus();
  }

  function fail(error: SendError) {
    resetTurnstile();
    setSending(false);
    setSendError(error);
  }

  // ---- the money: the Worker's rule, worked out here only to show it and to say what is chosen ----
  const giftOn = view.giftCodes && ready;
  const firstDue = starts.length > 0 ? balanceDueDate(Math.min(...starts), timeZone) : null;
  const rangeKey = `${gift?.code ?? ""}|${gift?.balanceMinor ?? ""}|${starts.join(",")}`;
  const server = serverRange !== null && serverRange.key === rangeKey ? serverRange : null;
  const full = server?.full ?? chosen.full;
  const split = giftOn && gift !== null && totals !== null ? cartSplit(totals, gift.balanceMinor, currency.toLowerCase(), full) : null;
  const used = split !== null && split.appliedMinor > 0 ? split : null;
  const range = server !== null ? { minCents: server.minCents, maxCents: server.maxCents } : totals === null ? { minCents: 0, maxCents: 0 } : paymentRange(totals, used?.appliedMinor ?? 0);
  const choice: PayChoice = full || range.minCents >= range.maxCents ? "full" : payChoice;
  const typed = choice === "other" ? judgeAmount(amountText, range, cardMinimum) : null;
  const amountProblem = typed !== null && !typed.ok ? typed.problem : null;
  const payNowCents = choice === "fees" ? range.minCents : choice === "full" ? range.maxCents : typed !== null && typed.ok ? typed.cents : null;
  // The problem with a typed amount is said once the visitor leaves the field or sends the form, not while they type.
  const shownProblem = amountProblem !== null && amountTouched ? problemWords(amountProblem, money, range, cardMinimum) : null;
  const balanceLeft = totals !== null && (payNowCents === null || totals.totalCents - (used?.appliedMinor ?? 0) - payNowCents > 0);

  function sayDue(cents: number | null) {
    if (cents !== null) say(words.gift.nowDue(cents === 0 ? words.summary.nothingNow : money(cents)));
  }

  function chooseAmount(next: PayChoice) {
    setPayChoice(next);
    setAmountTouched(false);
    setRangeNotice(null);
    sayDue(next === "fees" ? range.minCents : next === "full" ? range.maxCents : null);
  }

  async function submit(event: SyntheticEvent) {
    event.preventDefault();
    if (sending || !formRef.current || service === null || totals === null) return;
    if (!complete) return setSendError("chooseTimes");
    const entered = new FormData(formRef.current);
    const answers: Record<string, string | boolean> = {};
    for (const field of form.fields) {
      if (field.type === "checkbox" || field.type === "consent") answers[field.id] = entered.get(field.id) !== null;
      else {
        const value = entered.get(field.id);
        answers[field.id] = typeof value === "string" ? value : "";
      }
    }
    const trap = entered.get(honeypot.name);

    setSendError(null);
    setCartChanged(false);
    // A code typed and not applied would be forgotten and the full price charged, so it stops here.
    const code = entered.get(GIFT_FIELD);
    if (gift === null && typeof code === "string" && code.trim() !== "") {
      setGiftNotice(null);
      setGiftProblem("pending");
      return setGiftFocus((n) => n + 1);
    }
    const result = validateSubmission(form, answers);
    if (!result.ok) {
      showFieldErrors(result.fields, result.messages);
      if (result.fields.length === 0) setSendError("verification");
      return;
    }
    setErrors({});
    if (payNowCents === null) {
      setAmountTouched(true);
      setPayFocus((n) => n + 1);
      return;
    }
    if (!turnstileSiteKey(providers.turnstileSiteKey)) return setSendError("unavailable");

    setSending(true);
    const token = await getToken();
    if (!token) return fail(turnstileConfigError() ? "unavailable" : "verification");

    const request: CheckoutRequest = {
      service: service.id,
      party,
      starts,
      answers,
      cart: rings,
      payNow: payNowCents,
      ...(used === null || gift === null ? {} : { giftCode: gift.code, giftApplied: used.appliedMinor }),
      returnPath: window.location.pathname,
      [honeypot.name]: typeof trap === "string" ? trap : "",
      turnstileToken: token,
    };
    let response: Response;
    try {
      response = await fetch(CHECKOUT_PATH, { method: "POST", headers: { "content-type": "application/json" }, credentials: "same-origin", body: JSON.stringify(request) });
    } catch {
      return fail("unavailable");
    }
    const body = (await response.json().catch(() => null)) as CheckoutAnswer | null;
    if (body === null) return fail("unavailable");

    if (body.ok && body.kind === "checkout") {
      // The payment company's hosted page is the only place the visitor is sent; anything else in the answer is not trusted.
      if (!body.url.startsWith("https://")) return fail("unavailable");
      saveResume(browserStorage("session"), RESUME_KEY, { service: service.id, party, starts, answers, sessionId: body.sessionId, releaseToken: body.releaseToken ?? null, item: null, cart: rings, payChoice: choice, payNow: payNowCents });
      track("begin_checkout", { value: body.dueNow, currency: body.currency.toUpperCase() });
      window.location.assign(body.url);
      return;
    }
    if (body.ok) {
      clearResume(browserStorage("session"), RESUME_KEY);
      try {
        window.sessionStorage.setItem(FREE_SUMMARY_KEY, JSON.stringify({ ...body.summary, emailed: body.emailed }));
      } catch {
        // The thank-you page then says the booking is confirmed without its details.
      }
      removeBookedRings(rings.map((ring) => ring.id));
      router.push(FREE_THANKS_PATH);
      return;
    }
    switch (body.error) {
      case "invalid":
        resetTurnstile();
        setSending(false);
        return showFieldErrors(body.fields);
      case "taken": {
        resetTurnstile();
        setSending(false);
        const index = Math.min(Math.max(body.index, 0), starts.length - 1);
        const kept = starts.slice(0, index);
        setChosen({ serviceId: service.id, starts: kept, full: mustPayInFull(kept, timeZone) });
        setRefresh((previous) => ({ ...previous, [index]: (previous[index] ?? 0) + 1 }));
        setFocusIndex(index);
        setNotice({ index, text: words.taken });
        return;
      }
      case "amount_refused":
        // The Worker's own range replaces the one shown, and the visitor chooses again.
        resetTurnstile();
        setSending(false);
        setServerRange({ key: rangeKey, minCents: body.minCents, maxCents: body.maxCents, full: body.full });
        // The notice in the payment group's status says it once; saying it here too would read it twice.
        setRangeNotice(cartWords.amountsChanged);
        setPayChoice(body.full ? "full" : "fees");
        setAmountText("");
        setAmountTouched(false);
        return setPayFocus((n) => n + 1);
      case "changed":
        setCartChanged(true);
        return fail("cartChanged");
      case "gift_changed":
        // The error shows beside the button, inside a status region that announces it once; saying it again here put the
        // same text on the page twice.
        setGift((previous) => (previous === null ? null : { ...previous, balanceMinor: body.balanceMinor }));
        return fail("giftChanged");
      case "gift_refused":
        setGift(null);
        setGiftNotice(null);
        setGiftProblem(body.problem);
        setGiftFocus((n) => n + 1);
        resetTurnstile();
        return setSending(false);
      case "rate_limited":
        return fail("rateLimited");
      case "closed":
        return fail("closed");
      case "rejected":
        return fail("verification");
      default:
        return fail("unavailable");
    }
  }

  const dueNowText = payNowCents === null ? null : payNowCents === 0 ? words.summary.nothingNow : money(payNowCents);
  const summary: SummaryData | null =
    service === null || !complete || totals === null || payNowCents === null
      ? null
      : {
          serviceName: service.name,
          sessions: starts.map((start, index) => ({ heading: count > 1 ? words.sessionHeading(index + 1, count) : words.summary.when, label: formatLocal(start, timeZone) })),
          people: words.partyOutput(party),
          peopleLabel: words.summary.people(),
          money: {
            total: money(totals.totalCents),
            gift: used === null ? null : words.summary.giftAmount(money(used.appliedMinor)),
            dueNow: dueNowText ?? "",
            dueLater: totals.totalCents - (used?.appliedMinor ?? 0) - payNowCents > 0 ? money(totals.totalCents - (used?.appliedMinor ?? 0) - payNowCents) : null,
          },
          policy: null,
          giftCardLine: null,
          itemName: null,
        };
  const shown = service === null ? 0 : Math.min(starts.length + 1, count);
  const buttonLabel = sending ? words.working : payNowCents === null ? cartWords.payNowGeneric : payNowCents > 0 ? words.payButton(money(payNowCents)) : words.confirmButton;

  let content: ReactNode;
  if (text === undefined) content = null;
  else if (rings.length === 0) {
    content = (
      <>
        <p className="text-body">{cartWords.empty}</p>
        <div className="mt-4">
          <TextLink href={cartWords.choose.href}>{cartWords.choose.label}</TextLink>
        </div>
      </>
    );
  } else if (loaded.state === "loading") {
    content = (
      <p role="status" className="text-body">
        {cartWords.loading}
      </p>
    );
  } else if (loaded.state === "failed") {
    content = (
      <>
        <p role="alert" className="text-body">
          {cartWords.loadError}
        </p>
        <button type="button" onClick={retry} className="mt-3 inline-flex min-h-11 items-center font-ui font-medium text-green underline underline-offset-quarter-em">
          {cartWords.retry}
        </button>
      </>
    );
  } else if (!ready || totals === null || data === null || service === null) {
    content = (
      <>
        <p role="alert" className="text-body">
          {cartWords.stale}
        </p>
        <div className="mt-4">
          <TextLink href={cartWords.review.href}>{cartWords.review.label}</TextLink>
        </div>
      </>
    );
  } else {
    content = (
      <div className="space-y-8">
        <CartSummary totals={totals} data={data} headingId={`${prefix}-rings`} />
        <p className="text-list text-ink-2">{totals.hasStones ? cartWords.twoSessions : cartWords.oneSession}</p>

        <PartyStepper min={service.party.min} max={service.party.max} value={party} legend={cartWords.partyLegend} onChange={setParty} />
        {cleared !== null ? <p className="rounded-card bg-tint p-3 text-label text-ink">{cleared}</p> : null}

        {Array.from({ length: shown }, (_, index) => (
          <SessionPicker
            key={`${service.id}|${party}|${starts.slice(0, index).join(",")}|${refresh[index] ?? 0}`}
            service={service}
            party={party}
            index={index}
            before={starts.slice(0, index)}
            selected={starts[index] ?? null}
            timeZone={timeZone}
            contactHref={contact.href}
            notice={notice !== null && notice.index === index ? notice.text : null}
            focusOnMount={focusIndex === index}
            onPick={(start) => pick(index, start)}
          />
        ))}

        {complete ? (
          <form ref={formRef} method="post" noValidate onSubmit={submit} onFocus={startTurnstile} className="space-y-6 border-t border-hairline pt-8">
            <h3 ref={detailsHeading} tabIndex={-1} className="font-ui text-item font-bold">
              {words.detailsHeading}
            </h3>
            {form.fields.map((field) => (
              <FieldView key={field.id} field={field} ids={idsFor(field)} label={labelFor(field, false)} error={errors[field.id]} rich={false} emptyChoice="" group={groupFor(form, field, errors, idsFor)} />
            ))}
            <Honeypot id={`${prefix}-fax`} />
            {giftOn ? (
              <div>
                <p className="mb-3 text-list text-ink-2">{cartWords.giftLine}</p>
                <GiftCodeSlot
                  applied={gift}
                  split={split}
                  money={money}
                  problem={giftProblem}
                  notice={giftNotice}
                  focusCount={giftFocus}
                  onApply={(next) => {
                    setGift(next);
                    setGiftNotice(null);
                  }}
                  onRemove={() => {
                    setGift(null);
                    setGiftProblem(null);
                    setGiftNotice(words.gift.removed);
                  }}
                  onProblem={(next) => {
                    setGiftProblem(next);
                    if (next !== null) setGiftNotice(null);
                  }}
                />
              </div>
            ) : null}
            <PaymentChoice
              money={money}
              range={range}
              full={full}
              choice={choice}
              onChoice={chooseAmount}
              amountText={amountText}
              onAmountText={(next) => {
                setAmountText(next);
                setRangeNotice(null);
              }}
              onAmountBlur={() => setAmountTouched(true)}
              problem={shownProblem}
              dueText={firstDue === null ? null : dayName(firstDue)}
              balance={balanceLeft}
              notice={rangeNotice}
              inputRef={amountInput}
              legendRef={payLegend}
            />
            {summary !== null ? <BookingSummary data={summary} headingId={`${prefix}-summary`} /> : null}
            <section aria-labelledby={`${prefix}-terms`}>
              <h3 id={`${prefix}-terms`} className="font-ui text-item font-bold">
                {cartWords.termsHeading}
              </h3>
              <BookingTerms />
            </section>
            <div>
              {/* Turnstile draws here only if Cloudflare needs the visitor to click. */}
              <div ref={turnstileRef} className="not-empty:mb-4" />
              <SubmitButton label={buttonLabel} sending={sending} />
              <p className="mt-4 text-small text-ink-2">{payNowCents !== null && payNowCents > 0 ? words.payNote(payName) : used === null ? words.noPayNote : words.coveredNote}</p>
            </div>
            <div role="status">
              {sendError ? (
                <p className="text-label text-rust">
                  {words.errors[sendError]}{" "}
                  {sendError === "unavailable" || sendError === "closed" ? <TextLink href={contact.href}>{words.contactLink}</TextLink> : null}
                  {cartChanged ? <TextLink href={cartWords.review.href}>{cartWords.review.label}</TextLink> : null}
                </p>
              ) : null}
            </div>
          </form>
        ) : null}
      </div>
    );
  }

  return (
    <div className="hl-js-only rounded-panel bg-white p-6 shadow-card md:p-9">
      <div role="status" aria-live="polite">
        {cancelled ? <p className="mb-7 rounded-card bg-tint p-4 text-list">{words.cancelled}</p> : null}
      </div>
      <p role="status" aria-live="polite" className="sr-only">
        {announce}
      </p>
      {content}
    </div>
  );
}
