import type { Metadata } from "next";

import { CertificatesView } from "./certificates-view";

export const metadata: Metadata = { title: "Hədiyyə sertifikatları" };

export default function CertificatesPage() {
  return <CertificatesView />;
}
