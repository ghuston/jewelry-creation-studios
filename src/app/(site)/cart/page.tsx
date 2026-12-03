import type { Metadata } from "next";
import { CartView } from "@/components/hl/on-demand";
import { PageHero } from "@/components/hl/PageHero";
import catalogSettings from "@/content/catalog.json";
import { cartWords } from "@/content/cart";
import { pageMetadata } from "@/lib/metadata";

export const metadata: Metadata = pageMetadata({
  title: cartWords.title,
  description: cartWords.description,
  path: cartWords.path,
  noindex: true,
});

/** The cart: the rings saved in the visitor's browser. The words and the prices are filled in the browser, by CartView. */
export default function CartPage() {
  return (
    <div className="relative overflow-x-clip">
      <PageHero title={cartWords.title} />
      <CartView max={catalogSettings.cartMax} />
    </div>
  );
}
