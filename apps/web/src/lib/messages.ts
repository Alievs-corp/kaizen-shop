export type ThreadMessage = { id: string; createdAt: string };

export function mergeMessages<Message extends ThreadMessage>(
  known: readonly Message[],
  incoming: readonly Message[],
): Message[] {
  const byId = new Map([...known, ...incoming].map((message) => [message.id, message]));
  return [...byId.values()].sort(
    (left, right) =>
      Date.parse(left.createdAt) - Date.parse(right.createdAt) || left.id.localeCompare(right.id),
  );
}

export function nextOlderPage(loaded: number, pageSize: number): number {
  return Math.floor(loaded / pageSize);
}
