import { describe, expect, it } from "vitest";

import {
  canonicalSheetPath,
  findRosterPageIndex,
  findUnitsPageIndex,
} from "@/lib/sheet-page-index";

describe("sheet page indexes", () => {
  it("finds roster and units tabs by name after the portal is inserted", () => {
    const names = [
      "بوابة القيادة والديوان",
      "سجل القوات والكود العسكري",
      "رموز الوحدات التخصصية",
      "تقارير المسؤولين",
    ];

    expect(findRosterPageIndex(names)).toBe(1);
    expect(findUnitsPageIndex(names)).toBe(2);
  });

  it("returns -1 when a matching tab is absent", () => {
    expect(findRosterPageIndex(["بوابة القيادة والديوان"])).toBe(-1);
    expect(findUnitsPageIndex(["بوابة القيادة والديوان"])).toBe(-1);
  });

  it("canonicalizes legacy indexed paths to their named tabs", () => {
    const names = [
      "بوابة القيادة والديوان",
      "سجل القوات والكود العسكري",
      "رموز الوحدات التخصصية",
      "تقارير المسؤولين",
    ];

    expect(canonicalSheetPath(names, 0)).toBe("/");
    expect(canonicalSheetPath(names, 1)).toBe("/roster");
    expect(canonicalSheetPath(names, 2)).toBe("/units");
    expect(canonicalSheetPath(names, 3)).toBeUndefined();
  });
});
