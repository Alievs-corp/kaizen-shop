"use client";

import { DiscountShape, Lock1 } from "iconsax-reactjs";
import Link from "next/link";

import { RecordEditor } from "@/components/admin/record-form";
import { EmptyState } from "@/components/admin/states";
import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { useGetCampaignsQuery } from "@/lib/admin/api/promotions";

import { CampaignForm } from "./campaign-form";

const listPath = "/admin/campaigns";

export function CampaignEditor({ id }: { id?: string }) {
  const canManage = useViewer().role === "ADMIN";
  const query = useGetCampaignsQuery(undefined, { refetchOnMountOrArgChange: true });

  if (!id && !canManage) {
    return (
      <EmptyState
        icon={Lock1}
        title="Kampaniyanı yalnız administrator yarada bilər"
        action={
          <Button asChild variant="outline">
            <Link href={listPath}>Siyahıya qayıt</Link>
          </Button>
        }
      />
    );
  }

  return (
    <RecordEditor
      id={id}
      query={query}
      icon={DiscountShape}
      missing="Kampaniya tapılmadı"
      listPath={listPath}
    >
      {(campaign, onRemoved) => (
        <CampaignForm
          key={campaign?.id ?? "new"}
          campaign={campaign}
          canManage={canManage}
          onRemoved={onRemoved}
        />
      )}
    </RecordEditor>
  );
}
