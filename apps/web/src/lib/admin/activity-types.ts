import type { Accent } from "@/lib/api/types";

import type { LocalizedInput, LocalizedText } from "./types";

export type EventKind = "MEETUP" | "FESTIVAL" | "SCREENING";

export type GiveawayKind = "GIVEAWAY" | "CONTEST";

export type Look = { slug: string; accent: Accent; imageUrl: string | null; active: boolean };

type EventFacts = Look & {
  kind: EventKind;
  startsAt: string;
  endsAt: string;
  registrationClosesAt: string;
  capacity: number | null;
  cancelled: boolean;
};

export type AdminEvent = EventFacts & {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  description: LocalizedText;
  place: LocalizedText;
  registeredCount: number;
  updatedAt: string;
};

export type EventPayload = EventFacts & {
  title: LocalizedInput;
  summary: LocalizedInput;
  description: LocalizedInput;
  place: LocalizedInput;
};

type GiveawayFacts = Look & { kind: GiveawayKind; opensAt: string; closesAt: string; winnerCount: number };

export type AdminGiveaway = GiveawayFacts & {
  id: string;
  title: LocalizedText;
  prize: LocalizedText;
  rules: LocalizedText;
  drawnAt: string | null;
  entryCount: number;
  updatedAt: string;
};

export type GiveawayPayload = GiveawayFacts & {
  title: LocalizedInput;
  prize: LocalizedInput;
  rules: LocalizedInput;
};

export type SubmissionStatus = "PENDING" | "APPROVED" | "REJECTED";

type QuestFacts = Look & { reward: string; opensAt: string; closesAt: string; maxWinners: number | null };

export type AdminQuest = QuestFacts & {
  id: string;
  title: LocalizedText;
  description: LocalizedText;
  approvedCount: number;
  pendingCount: number;
  revision: number;
  updatedAt: string;
};

export type QuestPayload = QuestFacts & { title: LocalizedInput; description: LocalizedInput; revision?: number };

export type AdminSubmission = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  answer: string;
  reward: string;
  status: SubmissionStatus;
  revision: number;
  reason: string | null;
  reviewerName: string | null;
  reviewedAt: string | null;
  submittedAt: string;
};

export type SubmissionListArgs = {
  questId: string;
  q: string;
  status: SubmissionStatus | "";
  sort: { id: string; desc: boolean } | null;
  page: number;
  size: number;
};

export type AdminNews = Look & {
  id: string;
  title: LocalizedText;
  summary: LocalizedText;
  body: LocalizedText;
  publishedAt: string;
  updatedAt: string;
};

export type NewsPayload = Look & {
  title: LocalizedInput;
  summary: LocalizedInput;
  body: LocalizedInput;
  publishedAt: string;
};

export type AdminParticipant = {
  id: string;
  name: string | null;
  phone: string | null;
  email: string | null;
  answer: string;
  won: boolean;
  createdAt: string;
};

export type GiveawayDraw = {
  seed: string | null;
  entryCount: number;
  entriesDigest: string;
  actorId: string;
  createdAt: string;
  winners: string[];
};

export type GiveawayEntries = { entries: AdminParticipant[]; draw: GiveawayDraw | null };
