import { describe, expect, it } from "vitest";
import { parseSheet } from "@/lib/sheet-parse";

describe("parseSheet", () => {
  const page = parseSheet("سجل", [
    ["وزارة الدفاع | السجل"],
    ["OFFICIAL ROSTER"],
    ["إجمالي القوة", "", "القيادات", "", "الفرق", "القوات"],
    ["86", "", "9", "", "4", "77"],
    ["#", "الكود", "الاسم", "الرتبة", "الفئة", "الحالة", "الفرق"],
    ["1", "DOD-H01", "Chris", "وزير", "القيادة العليا", "نشط", "—"],
    ["2", "DOD-T01", "Leo", "مقدم", "سلك الضباط", "نشط"],
    ["المجموع العام", "2", "إجمالي", "", "", "2 نشط", "0 معين"],
    [],
    ["قسم ثان"],
    ["رمز", "اسم"],
    ["DOD-M", "الشرطة"],
  ]);

  it("reads the titles and the summary figures", () => {
    expect(page.title).toBe("وزارة الدفاع | السجل");
    expect(page.subtitle).toBe("OFFICIAL ROSTER");
    expect(page.stats).toEqual([
      { label: "إجمالي القوة", value: "86" },
      { label: "القيادات", value: "9" },
      { label: "الفرق", value: "4" },
      { label: "القوات", value: "77" },
    ]);
  });

  it("keeps the total row out of the people rows and pads short rows", () => {
    const table = page.tables[0];
    expect(table?.rows).toHaveLength(2);
    expect(table?.rows[1]).toEqual(["2", "DOD-T01", "Leo", "مقدم", "سلك الضباط", "نشط", ""]);
    expect(table?.footer[0]).toBe("المجموع العام");
  });

  it("starts a new table under each section title", () => {
    expect(page.tables).toHaveLength(2);
    expect(page.tables[1]?.title).toBe("قسم ثان");
    expect(page.tables[1]?.rows).toEqual([["DOD-M", "الشرطة"]]);
  });
});
