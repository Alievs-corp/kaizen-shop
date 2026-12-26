import type { Metadata } from "next";

import { CampaignEditor } from "../campaign-editor";

export const metadata: Metadata = { title: "Yeni kampaniya" };

export default function NewCampaignPage() {
  return <CampaignEditor />;
}
