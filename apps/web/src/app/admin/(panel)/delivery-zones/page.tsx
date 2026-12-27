import type { Metadata } from "next";

import { DeliveryZonesView } from "./delivery-zones-view";

export const metadata: Metadata = { title: "Çatdırılma" };

export default function DeliveryZonesPage() {
  return <DeliveryZonesView />;
}
