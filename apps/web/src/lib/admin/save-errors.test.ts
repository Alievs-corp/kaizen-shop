import { describe, expect, it } from "vitest";

import { saveConflict } from "./save-errors";

const written = "Reference already used";

describe("saveConflict", () => {
  it("calls only the named conflict already written", () => {
    expect(saveConflict({ status: 409, message: written, fields: {} }, written)).toBe("written");
    expect(saveConflict({ status: 409, message: "Conflicting update", fields: {} }, written)).toBe("retry");
  });

  it("leaves other failures alone", () => {
    expect(saveConflict({ status: 400, message: written, fields: {} }, written)).toBeNull();
    expect(saveConflict(new Error("offline"), written)).toBeNull();
  });
});
