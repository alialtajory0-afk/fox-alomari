import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

import { SheetError, SheetNotFound } from "@/components/sheet-states";
import { EmptyPage, PageHeading, SiteShell, StatGrid } from "@/components/site-shell";
import { TableExplorer } from "@/components/table-explorer";
import { sheetQuery } from "@/lib/sheet-query";

const title = "سجل القوات والكود العسكري | وزارة الدفاع";
const description = "السجل الرسمي للقوات المسلحة: الأكواد العسكرية، الرتب، الفئات وحالة الخدمة.";

export const Route = createFileRoute("/")({
  validateSearch: z.object({
    q: z.string().optional(),
    cat: z.string().optional(),
    status: z.string().optional(),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sheetQuery),
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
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
  const page = data.pages[0];
  const table = page?.tables[0];

  const update = (patch: { q?: string | undefined; cat?: string | undefined; status?: string | undefined }) =>
    void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true, resetScroll: false });

  const column = (word: string, fallback: number) => {
    const found = table?.headers.findIndex((header) => header.includes(word)) ?? -1;
    return found >= 0 ? found : fallback;
  };

  return (
    <SiteShell tabs={tabs}>
      {page && table ? (
        <>
          <PageHeading page={page} />
          <StatGrid page={page} />
          <div className="mt-8">
            <TableExplorer
              table={table}
              query={search.q ?? ""}
              onQuery={(value) => update({ q: value || undefined })}
              searchLabel="ابحث بالاسم أو الكود أو الرتبة"
              filters={[
                { column: column("الفئة", 4), value: search.cat, onChange: (cat) => update({ cat }) },
                { column: column("حالة", 5), value: search.status, onChange: (status) => update({ status }) },
              ]}
            />
          </div>
        </>
      ) : (
        <EmptyPage />
      )}
    </SiteShell>
  );
}
