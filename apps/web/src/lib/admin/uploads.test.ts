import { describe, expect, it } from "vitest";

import { inactiveSellerText } from "./seller-area";
import { describeUploadError, uploadAddress } from "./uploads";

describe("uploadAddress", () => {
  it("sends sellers to their own endpoint", () => {
    expect(uploadAddress("SELLER")).toBe("seller/media/images");
    expect(uploadAddress("STAFF")).toBe("admin/media/images");
    expect(uploadAddress("ADMIN")).toBe("admin/media/images");
  });
});

describe("describeUploadError", () => {
  it("does not suggest a retry when the account may not upload", () => {
    expect(describeUploadError("a.png", { status: 403, message: "", fields: {} }, "STAFF")).toContain("icazəniz yoxdur");
    expect(describeUploadError("a.png", { status: 500, message: "", fields: {} }, "STAFF")).toContain("Yenidən cəhd edin");
  });

  it("tells an inactive seller why the upload was refused", () => {
    expect(describeUploadError("a.png", { status: 403, message: "", fields: {} }, "SELLER")).toBe(
      `a.png: ${inactiveSellerText}`,
    );
  });
});
