import type { ActivityEvent, Giveaway, Quest } from "@/lib/api/types";

export const activityPageSize = 12;

export const maxAnswer = 1000;

export type EventStage = "cancelled" | "past" | "started" | "closed" | "full" | "open";

export function eventStage(
  event: Pick<ActivityEvent, "registration" | "startsAt" | "endsAt">,
  now = Date.now(),
): EventStage {
  if (event.registration === "CANCELLED") return "cancelled";
  if (Date.parse(event.endsAt) <= now) return "past";
  if (Date.parse(event.startsAt) <= now) return "started";
  if (event.registration === "CLOSED") return "closed";
  return event.registration === "FULL" ? "full" : "open";
}

export function canCancelRegistration(stage: EventStage): boolean {
  return stage === "open" || stage === "full" || stage === "closed";
}

export function currentGiveaways<T extends Pick<Giveaway, "phase">>(giveaways: readonly T[]): T[] {
  return giveaways.filter((giveaway) => giveaway.phase !== "DRAWN");
}

export function currentQuests<T extends Pick<Quest, "phase">>(quests: readonly T[]): T[] {
  return quests.filter((quest) => quest.phase !== "CLOSED");
}

export function checkAnswer(value: string): "answerMissing" | "answerLong" | null {
  const answer = value.trim();
  if (!answer) return "answerMissing";
  return answer.length > maxAnswer ? "answerLong" : null;
}

type RawQuery = Record<string, string | string[] | undefined>;

export type ActivityFilters = { past: boolean; page: number };

export function readActivityFilters(query: RawQuery): ActivityFilters {
  const page = Number(query.page);
  return { past: query.past === "true", page: Number.isInteger(page) && page > 0 ? page : 0 };
}

export function activityHref(path: string, { past, page }: Partial<ActivityFilters>): string {
  const params = new URLSearchParams();
  if (past) params.set("past", "true");
  if (page) params.set("page", String(page));
  const search = params.toString();
  return search ? `${path}?${search}` : path;
}
