"use client";

import { Profile2User } from "iconsax-reactjs";
import Link from "next/link";

import { FormSection } from "@/components/admin/form";
import { FormSkeleton } from "@/components/admin/form-skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { AccountStatusBadge } from "@/components/admin/status-badge";
import { useViewer } from "@/components/admin/viewer";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { canOpen } from "@/lib/admin/access";
import { languageLabels } from "@/lib/admin/accounts";
import { useGetCustomerQuery } from "@/lib/admin/api/customers";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { contactOf, formatDateTime } from "@/lib/admin/format";

import { CustomerOrders } from "./customer-orders";

const listPath = "/admin/customers";

export function CustomerView({ id }: { id: string }) {
  const viewer = useViewer();
  const { data, error, refetch } = useGetCustomerQuery(id, { refetchOnMountOrArgChange: true });

  const back = (
    <Button asChild variant="outline">
      <Link href={listPath}>Siyahıya qayıt</Link>
    </Button>
  );

  if (error) {
    if (isAdminApiError(error) && (error.status === 404 || error.status === 400)) {
      return <EmptyState icon={Profile2User} title="Müştəri tapılmadı" action={back} />;
    }
    return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  }
  if (!data) return <FormSkeleton />;

  const facts = [
    ["E-poçt", data.email ?? "—"],
    ["Telefon", data.phone ?? "—"],
    ["Ad", data.name || "Yazılmayıb"],
    ["Dil", languageLabels[data.locale] ?? data.locale],
    ["Qeydiyyat", formatDateTime(data.createdAt)],
  ] as const;

  return (
    <>
      <PageHeader title={data.name || contactOf(data)} description="Müştərinin profili və ünvanları." actions={back} />
      <div className="grid items-start gap-4 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <FormSection title={`Ünvanlar (${data.addresses.length})`}>
            {data.addresses.length === 0 ? (
              <p className="text-muted-foreground">Müştəri hələ ünvan əlavə etməyib.</p>
            ) : (
              <ul className="flex flex-col divide-y divide-border">
                {data.addresses.map((address) => (
                  <li key={address.id} className="flex flex-col gap-1 py-3 break-words first:pt-0 last:pb-0">
                    <span className="flex flex-wrap items-center gap-2 font-bold">
                      {address.label ?? address.city}
                      {address.isDefault ? <Badge variant="success">Əsas</Badge> : null}
                    </span>
                    <span>{`${address.city}, ${address.line}`}</span>
                    <span className="text-muted-foreground">{`${address.recipientName}, ${address.phone}`}</span>
                    {address.note ? <span className="text-muted-foreground">{`Qeyd: ${address.note}`}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </FormSection>
          {canOpen(viewer, "/admin/orders") ? <CustomerOrders userId={data.id} /> : null}
        </div>
        <FormSection title="Hesab">
          <dl className="flex flex-col gap-3">
            <div>
              <dt className="text-xs text-muted-foreground">Status</dt>
              <dd className="mt-1">
                <AccountStatusBadge status={data.status} />
              </dd>
            </div>
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="font-bold break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </FormSection>
      </div>
    </>
  );
}
