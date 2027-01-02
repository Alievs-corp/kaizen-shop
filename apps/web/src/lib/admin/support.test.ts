import { describe, expect, it } from "vitest";

import { toCsv } from "./csv";
import { conversationCsv, conversationParams, type AdminConversation } from "./support";

const conversation: AdminConversation = {
  id: "c1",
  status: "OPEN",
  customer: { id: "u1", phone: "+994501112233", email: null, name: '=HYPERLINK("http://evil.test";"x")' },
  assignee: null,
  lastMessage: "@SUM(A1);\"x\"",
  lastMessageAuthor: "CUSTOMER",
  lastMessageAt: "2026-01-01T10:00:00Z",
  unreadCount: 2,
  createdAt: "2026-01-01T09:00:00Z",
};

describe("conversationCsv", () => {
  it("never lets customer text become a formula or a new cell", () => {
    const line = toCsv(conversationCsv([conversation])).split("\r\n")[1];
    expect(line).toContain(`"'=HYPERLINK(""http://evil.test"";""x"")"`);
    expect(line).toContain(`"'@SUM(A1);""x"""`);
    expect(line).toContain(`"'+994501112233"`);
  });
});

describe("conversationParams", () => {
  it("sends only the filters that are set", () => {
    const base = { q: "", status: "", assignee: "", unread: false, sort: null, page: 0, size: 20 } as const;
    expect(conversationParams(base)).toEqual({ page: 0, size: 20 });
    expect(
      conversationParams({
        ...base,
        assignee: "me",
        unread: true,
        sort: { id: "lastMessageAt", desc: true },
      }),
    ).toEqual({ page: 0, size: 20, assignee: "me", unread: true, sort: "updated_desc" });
  });
});
