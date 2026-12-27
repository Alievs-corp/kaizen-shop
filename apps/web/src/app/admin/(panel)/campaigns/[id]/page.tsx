import type { Metadata } from "next";

import { CampaignEditor } from "../campaign-editor";

export const metadata: Metadata = { title: "Kampaniya" };

export default async function EditCampaignPage({ params }: PageProps<"/admin/campaigns/[id]">) {
  const { id } = await params;
  return <CampaignEditor id={id} />;
}
