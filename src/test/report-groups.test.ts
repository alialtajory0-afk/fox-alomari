import { describe, expect, it } from "vitest";

import { groupReportSections } from "@/lib/report-groups";
import type { SheetTable } from "@/lib/sheet-parse";

describe("groupReportSections", () => {
  const reportTable: SheetTable = {
    title: "أولاً: سجل التقارير المعتمدة",
    headers: ["رقم التقرير", "اسم التقرير"],
    rows: [
      ["MOD-REP-01", "سجل الأفراد والفرق"],
      ["MOD-REP-02", "سجل المعدات"],
    ],
    footer: [],
  };

  it("attaches unlabelled sections after the report list to the first report", () => {
    const details: SheetTable = {
      title: "ثانياً: سجل الأفراد والفرق",
      headers: ["الاسم", "الفرقة"],
      rows: [["علي", "الأولى"]],
      footer: [],
    };

    const result = groupReportSections([reportTable, details]);

    expect(result?.groups.map((group) => group.id)).toEqual(["MOD-REP-01", "MOD-REP-02"]);
    expect(result?.groups[0]?.details).toEqual([details]);
    expect(result?.groups[1]?.details).toEqual([]);
  });

  it("routes sections by report code and keeps following sections with that report", () => {
    const reportTwoDetails: SheetTable = {
      title: "تفاصيل MOD-REP-02",
      headers: ["المعدة"],
      rows: [["لاسلكي"]],
      footer: [],
    };
    const followup: SheetTable = {
      title: "بيانات إضافية",
      headers: ["الحالة"],
      rows: [["جاهز"]],
      footer: [],
    };

    const result = groupReportSections([reportTable, reportTwoDetails, followup]);

    expect(result?.groups[0]?.details).toEqual([]);
    expect(result?.groups[1]?.details).toEqual([reportTwoDetails, followup]);
  });

  it("returns null when there is no approved-reports table", () => {
    expect(
      groupReportSections([{ title: "قائمة", headers: ["الاسم"], rows: [["علي"]], footer: [] }]),
    ).toBeNull();
  });
});
