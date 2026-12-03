import { cartGiftSplit } from "@/cart/totals";
import { CARD_MINIMUM, redeemSplit } from "@/gift-cards/redeem";
import { GiftCode } from "./GiftCode";
import type { CartPrice, GiftCodeProps, GiftPrice, GiftSplit } from "./gift-code-types";

// Used in place of ./gift-code-slot.tsx when the build takes gift certificates (see next.config.ts).
export function GiftCodeSlot(props: GiftCodeProps) {
  return <GiftCode {...props} />;
}

export function giftSplit(price: GiftPrice, balanceMinor: number, currency: string): GiftSplit | null {
  const minimum = (CARD_MINIMUM as Record<string, number | undefined>)[currency];
  return minimum === undefined ? null : redeemSplit(price, balanceMinor, minimum);
}

export function cartSplit(totals: CartPrice, balanceMinor: number, currency: string, full: boolean): GiftSplit | null {
  const minimum = (CARD_MINIMUM as Record<string, number | undefined>)[currency];
  return minimum === undefined ? null : cartGiftSplit(totals, balanceMinor, minimum, full);
}
