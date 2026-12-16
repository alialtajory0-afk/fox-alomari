import { describe, expect, it } from "vitest";

import {
  applicationStatusDotTone,
  applicationStatusTone,
  isApplicationStatusHeader,
} from "@/lib/unit-application-status";

describe("unit application status", () => {
  it("recognizes application columns", () => {
    expect(isApplicationStatusHeader("التقديم")).toBe(true);
    expect(isApplicationStatusHeader("حالة القبول")).toBe(true);
    expect(isApplicationStatusHeader("رمز الوحدة")).toBe(false);
  });

  it("marks open and closed application statuses with matching colors", () => {
    expect(applicationStatusTone("التقديم مفتوح")).toContain("emerald");
    expect(applicationStatusDotTone("مفتوح")).toBe("bg-emerald-400");
    expect(applicationStatusTone("التقديم مقفل")).toContain("red-");
    expect(applicationStatusTone("مقفول")).toContain("red-");
    expect(applicationStatusDotTone("مغلق")).toBe("bg-red-400");
    expect(applicationStatusTone("غير متاح")).toContain("red-");
    expect(applicationStatusTone("غير مفتوح")).toContain("red-");
  });

  it("leaves unrecognized statuses neutral", () => {
    expect(applicationStatusTone("بانتظار التحديث")).toContain("muted-foreground");
  });
});
