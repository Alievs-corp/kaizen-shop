import { z } from "zod";

import type { CsvValue } from "./csv";
import { requiredText } from "./fields";
import { contactOf, formatDateTime } from "./format";
import type { ProductSorting } from "./types";

export type ConversationStatus = "OPEN" | "WAITING" | "CLOSED";

export type MessageAuthor = "CUSTOMER" | "STAFF";

export type Person = { id: string; phone: string | null; email: string | null; name: string | null };

export type AdminConversation = {
  id: string;
  status: ConversationStatus;
  customer: Person;
  assignee: Person | null;
  lastMessage: string;
  lastMessageAuthor: MessageAuthor;
  lastMessageAt: string;
  unreadCount: number;
  createdAt: string;
};

export type AdminMessage = {
  id: string;
  author: MessageAuthor;
  sender: Person | null;
  text: string;
  createdAt: string;
};

export type AssigneeFilter = "me" | "none";

export type ConversationFilter = {
  q: string;
  status: ConversationStatus | "";
  assignee: AssigneeFilter | "";
  unread: boolean;
};

export type ConversationListArgs = ConversationFilter & { sort: ProductSorting | null; page: number; size: number };

export const messageLimit = 2000;

export const conversationStatusLabels: Record<ConversationStatus, string> = {
  OPEN: "Cavab gözləyir",
  WAITING: "Cavablandırılıb",
  CLOSED: "Bağlanıb",
};

export const conversationStatusOptions = (Object.keys(conversationStatusLabels) as ConversationStatus[]).map(
  (value) => ({ value, label: conversationStatusLabels[value] }),
);

export const assigneeOptions: { value: AssigneeFilter; label: string }[] = [
  { value: "me", label: "Mənə təyin olunan" },
  { value: "none", label: "Təyin olunmayan" },
];

export const replySchema = z.object({ text: requiredText(messageLimit, "Cavabı yazın") });

const sortKeys: Record<string, string> = { lastMessageAt: "updated", createdAt: "created", status: "status" };

export function conversationParams({ q, status, assignee, unread, sort, page, size }: ConversationListArgs) {
  const sortKey = sort && Object.hasOwn(sortKeys, sort.id) ? sortKeys[sort.id] : undefined;
  return {
    page,
    size,
    ...(q ? { q } : {}),
    ...(status ? { status } : {}),
    ...(assignee ? { assignee } : {}),
    ...(unread ? { unread } : {}),
    ...(sortKey ? { sort: `${sortKey}_${sort?.desc ? "desc" : "asc"}` } : {}),
  };
}

export function personName(person: Person | null): string {
  if (!person) return "";
  return person.name || contactOf(person);
}

export function conversationCsv(rows: readonly AdminConversation[]): CsvValue[][] {
  return [
    ["Müştəri", "Telefon", "E-poçt", "Status", "Məsul", "Oxunmamış", "Son mesaj", "Son mesajın vaxtı", "Yaradılıb"],
    ...rows.map((row) => [
      row.customer.name,
      row.customer.phone,
      row.customer.email,
      conversationStatusLabels[row.status],
      personName(row.assignee),
      row.unreadCount,
      row.lastMessage,
      formatDateTime(row.lastMessageAt),
      formatDateTime(row.createdAt),
    ]),
  ];
}
