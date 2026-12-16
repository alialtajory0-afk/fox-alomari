import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SheetError, SheetNotFound } from "@/components/sheet-states";
import { RosterView } from "@/components/roster-view";
import type { RosterSearch } from "@/components/roster-view";
import { findRosterPageIndex } from "@/lib/sheet-page-index";
import { sheetQuery } from "@/lib/sheet-query";

export const Route = createFileRoute("/roster")({
  validateSearch: z.object({
    q: z.string().optional(),
    cat: z.string().optional(),
    status: z.string().optional(),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sheetQuery),
  head: () => ({
    meta: [
      { title: "سجل القوات والكود العسكري | وزارة الدفاع" },
      {
        name: "description",
        content: "السجل الرسمي للقوات المسلحة: الأكواد العسكرية، الرتب، الفئات وحالة الخدمة.",
      },
    ],
  }),
  component: RosterPage,
  errorComponent: SheetError,
  notFoundComponent: SheetNotFound,
});

function RosterPage() {
  const { data } = useSuspenseQuery(sheetQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tabs = data.pages.map((page) => page.name);
  const pageIndex = findRosterPageIndex(tabs);

  const update = (patch: RosterSearch) =>
    void navigate({
      to: ".",
      search: (previous) => ({ ...previous, ...patch }),
      replace: true,
      resetScroll: false,
    });

  return (
    <RosterView
      page={data.pages[pageIndex >= 0 ? pageIndex : 0]}
      tabs={tabs}
      search={search}
      onSearchChange={update}
    />
  );
}
