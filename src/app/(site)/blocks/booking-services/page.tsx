import type { Metadata } from "next";
import { BlockView } from "@/blocks/BlockRenderer";
import { EnterObserver } from "@/blocks/EnterObserver";
import { bookingDefinition } from "@/blocks/library/booking/definition";
import type { BlockInstance } from "@/blocks/schema";
import { Container } from "@/components/hl/Container";
import { BOOKING_BLOCK } from "@/booking/schema";
import { showcase } from "@/content/showcase";
import { getServicesShowcaseBooking } from "@/lib/booking";
import { pageMetadata } from "@/lib/metadata";
import { servicesShowcaseRoute } from "@/lib/routes";

export const metadata: Metadata = pageMetadata({ title: showcase.bookingServices.title, description: showcase.bookingServices.description, path: servicesShowcaseRoute, noindex: true });

const block: BlockInstance = { type: BOOKING_BLOCK, variant: "panel", anchor: "showcase-booking-panel", content: bookingDefinition.example };

/**
 * The booking block as the template ships it: the visitor chooses a service card (a free consultation or a two-session workshop
 * with a deposit). This site books from its cart, so /blocks shows that flow; this page keeps the service flow under test. It is
 * under /blocks, so a production build removes it with the showcase (scripts/finish-build.mjs).
 */
export default function BookingServicesShowcasePage() {
  const booking = getServicesShowcaseBooking() ?? undefined;
  return (
    <div className="relative overflow-x-clip pt-16">
      <Container>
        <h1 className="font-ui text-h2 font-bold">{showcase.bookingServices.heading}</h1>
      </Container>
      <BlockView block={block} index={0} primary={false} booking={booking} />
      <EnterObserver />
    </div>
  );
}
