"use client";

import { Messages1 } from "iconsax-reactjs";
import Link from "next/link";
import { toast } from "sonner";

import { FormSkeleton } from "@/components/admin/form-skeleton";
import { PageHeader } from "@/components/admin/page-header";
import { EmptyState, ErrorState } from "@/components/admin/states";
import { ConversationStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { describeError, isAdminApiError } from "@/lib/admin/api/errors";
import { contactOf } from "@/lib/admin/format";
import {
  useAssignConversationMutation,
  useChangeConversationStatusMutation,
  useGetConversationQuery,
  useGetSupportStaffQuery,
} from "@/lib/admin/api/support";
import { personName, type AdminConversation, type ConversationStatus } from "@/lib/admin/support";

import { ConversationThread } from "./conversation-thread";

const nobody = "none";

function AssigneeSelect({ conversation }: { conversation: AdminConversation }) {
  const { data: staff = [], error } = useGetSupportStaffQuery();
  const [assign, { isLoading }] = useAssignConversationMutation();
  const current = conversation.assignee;
  const people = current && !staff.some((person) => person.id === current.id) ? [current, ...staff] : staff;

  async function choose(value: string) {
    try {
      await assign({ id: conversation.id, assigneeId: value === nobody ? null : value }).unwrap();
    } catch (failure) {
      toast.error(describeError(failure));
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="assignee">Məsul</Label>
      <Select value={current?.id ?? nobody} onValueChange={choose} disabled={isLoading || Boolean(error)}>
        <SelectTrigger id="assignee" className="w-48">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={nobody}>Təyin olunmayıb</SelectItem>
          {people.map((person) => (
            <SelectItem key={person.id} value={person.id}>
              {personName(person)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function StatusButton({ conversation }: { conversation: AdminConversation }) {
  const [changeStatus, { isLoading }] = useChangeConversationStatusMutation();
  const closed = conversation.status === "CLOSED";

  async function change() {
    const status: ConversationStatus = closed ? "OPEN" : "CLOSED";
    try {
      await changeStatus({ id: conversation.id, status }).unwrap();
    } catch (failure) {
      toast.error(describeError(failure));
    }
  }

  return (
    <Button variant="outline" onClick={change} disabled={isLoading}>
      {closed ? "Yenidən aç" : "Yazışmanı bağla"}
    </Button>
  );
}

export function ConversationView({ id }: { id: string }) {
  const { data, error, refetch } = useGetConversationQuery(id, {
    pollingInterval: 15_000,
    skipPollingIfUnfocused: true,
    refetchOnMountOrArgChange: true,
  });

  if (!data) {
    if (!error) return <FormSkeleton />;
    if (isAdminApiError(error) && (error.status === 404 || error.status === 400)) {
      return (
        <EmptyState
          icon={Messages1}
          title="Yazışma tapılmadı"
          action={
            <Button asChild variant="outline">
              <Link href="/admin/support">Siyahıya qayıt</Link>
            </Button>
          }
        />
      );
    }
    return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  }

  return (
    <>
      <PageHeader
        title={personName(data.customer)}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span className="tabular-nums">{contactOf(data.customer)}</span>
            <ConversationStatusBadge status={data.status} />
          </span>
        }
        actions={
          <>
            <AssigneeSelect conversation={data} />
            <StatusButton conversation={data} />
            <Button asChild variant="outline">
              <Link href="/admin/support">Siyahıya qayıt</Link>
            </Button>
          </>
        }
      />
      <ConversationThread id={id} />
    </>
  );
}
