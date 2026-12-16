import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { TableExplorer } from "@/components/table-explorer";

describe("TableExplorer status colors", () => {
  it("shows verified and approved statuses in green, but not their negations", () => {
    render(
      <TableExplorer
        table={{
          title: "",
          headers: ["الحالة"],
          rows: [["موثق"], ["معتمد"], ["غير موثق"], ["غير معتمد"]],
          footer: [],
        }}
        query=""
        onQuery={vi.fn()}
        filters={[]}
        searchLabel="ابحث"
      />,
    );

    for (const status of ["موثق", "معتمد"]) {
      for (const badge of screen.getAllByText(status)) {
        expect(badge).toHaveClass("text-success");
      }
    }

    for (const status of ["غير موثق", "غير معتمد"]) {
      for (const badge of screen.getAllByText(status)) {
        expect(badge).toHaveClass("text-destructive");
      }
    }
  });
});
