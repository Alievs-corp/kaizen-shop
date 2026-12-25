import type { Metadata } from "next";

import { GiveawayEditor } from "../giveaway-editor";

export const metadata: Metadata = { title: "Çəkilişin redaktəsi" };

export default async function EditGiveawayPage({ params }: PageProps<"/admin/giveaways/[id]">) {
  const { id } = await params;
  return <GiveawayEditor id={id} />;
}
