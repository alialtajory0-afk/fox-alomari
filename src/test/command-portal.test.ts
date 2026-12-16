import { describe, expect, it } from "vitest";

import { findCommandPortalIndex } from "@/lib/command-portal";

describe("findCommandPortalIndex", () => {
  it("finds the command portal by its name regardless of its position", () => {
    expect(
      findCommandPortalIndex(["السجل", "رموز الوحدات التخصصية", "بوابة القيادة والديوان"]),
    ).toBe(2);
  });

  it("returns -1 when the portal tab is not present", () => {
    expect(findCommandPortalIndex(["السجل", "رموز الوحدات التخصصية"])).toBe(-1);
  });
});
