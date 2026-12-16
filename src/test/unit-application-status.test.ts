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
    expect(applicationStatusTone("مفتوح")).toContain("success");
    expect(applicationStatusDotTone("مفتوح")).toBe("bg-success");
    expect(applicationStatusTone("مغلق")).toContain("destructive");
    expect(applicationStatusDotTone("مغلق")).toBe("bg-destructive");
    expect(applicationStatusTone("غير متاح")).toContain("destructive");
  });

  it("leaves unrecognized statuses neutral", () => {
    expect(applicationStatusTone("بانتظار التحديث")).toContain("muted-foreground");
  });
});
