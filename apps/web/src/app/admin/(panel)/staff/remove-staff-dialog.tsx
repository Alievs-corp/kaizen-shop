"use client";

import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { staffConflict, type StaffMember } from "@/lib/admin/accounts";
import { describeError } from "@/lib/admin/api/errors";
import { useRemoveStaffMutation } from "@/lib/admin/api/staff";

export function RemoveStaffDialog({
  member,
  onClose,
  onRemoved,
}: {
  member: StaffMember;
  onClose: () => void;
  onRemoved?: () => void;
}) {
  const [removeStaff] = useRemoveStaffMutation();
  const name = member.name || member.phone;

  async function confirm() {
    try {
      await removeStaff(member.id).unwrap();
    } catch (error) {
      return staffConflict(error) ?? describeError(error);
    }
    toast.success(`${name} artıq əməkdaş deyil.`);
    onRemoved?.();
    return null;
  }

  return (
    <ConfirmDialog
      title={`${name} əməkdaşlıqdan çıxarılsın?`}
      description="Hesab silinmir, adi müştəri hesabına çevrilir. Admin panelinə giriş dərhal bağlanır."
      confirmLabel="Çıxar"
      destructive
      onClose={onClose}
      onConfirm={confirm}
    />
  );
}
