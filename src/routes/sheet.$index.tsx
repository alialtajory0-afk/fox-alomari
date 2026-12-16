import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { SheetError, SheetNotFound } from "@/components/sheet-states";
import { EmptyPage, PageHeading, SiteShell, StatGrid } from "@/components/site-shell";
import { TableExplorer } from "@/components/table-explorer";
import type { SheetTable } from "@/lib/sheet-parse";
import { sheetQuery } from "@/lib/sheet-query";

export const Route = createFileRoute("/sheet/$index")({
  loader: ({ context }) => context.queryClient.ensureQueryData(sheetQuery),
  head: ({ loaderData, params }) => ({
    meta: [{ title: `${loaderData?.pages[Number(params.index)]?.name ?? "صفحة"} | وزارة الدفاع` }],
  }),
  component: ExtraPage,
  errorComponent: SheetError,
  notFoundComponent: SheetNotFound,
});

function SearchableTable({ table }: { table: SheetTable }) {
  const [query, setQuery] = useState("");
  return (
    <TableExplorer table={table} query={query} onQuery={setQuery} searchLabel="ابحث في الجدول" filters={[]} />
  );
}

function ExtraPage() {
  const { data } = useSuspenseQuery(sheetQuery);
  const { index } = Route.useParams();
  const position = Number(index);
  const page = position >= 2 ? data.pages[position] : undefined;
  if (!page) return <SheetNotFound />;
  const tabs = data.pages.map((item) => item.name);

  return (
    <SiteShell tabs={tabs}>
      <PageHeading page={page} />
      <StatGrid page={page} />
      {page.tables.length > 0 ? (
        page.tables.map((table, i) => (
          <div key={i} className="mt-8">
            <SearchableTable table={table} />
          </div>
        ))
      ) : (
        <div className="mt-8">
          <EmptyPage />
        </div>
      )}
    </SiteShell>
  );
}
