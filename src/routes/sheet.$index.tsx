import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { ChevronDown, ChevronUp } from "lucide-react";

import { SheetError, SheetNotFound } from "@/components/sheet-states";
import { EmptyPage, PageHeading, SiteShell, StatGrid } from "@/components/site-shell";
import { TableExplorer } from "@/components/table-explorer";
import { canonicalSheetPath } from "@/lib/sheet-page-index";
import { groupReportSections, type ReportGroup } from "@/lib/report-groups";
import type { SheetPage, SheetTable } from "@/lib/sheet-parse";
import { sheetQuery } from "@/lib/sheet-query";

export const Route = createFileRoute("/sheet/$index")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(sheetQuery);
    const canonicalPath = canonicalSheetPath(
      data.pages.map((page) => page.name),
      Number(params.index),
    );
    if (canonicalPath) throw redirect({ to: canonicalPath });
    return data;
  },
  head: ({ loaderData, params }) => ({
    meta: [{ title: `${loaderData?.pages[Number(params.index)]?.name ?? "صفحة"} | وزارة الدفاع` }],
  }),
  component: ExtraPage,
  errorComponent: SheetError,
  notFoundComponent: SheetNotFound,
});

function ReportCard({
  group,
  table,
  expanded,
  onToggle,
}: {
  group: ReportGroup;
  table: SheetTable;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <article className="overflow-hidden rounded-md border border-border bg-card">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 p-4 text-start transition-colors hover:bg-accent/40 sm:p-5"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <bdi className="rounded-sm bg-accent px-2 py-1 font-mono text-sm font-bold text-primary">
              {group.id}
            </bdi>
            <span className="text-base font-black">{group.title}</span>
          </span>
          <span className="mt-2 block text-xs text-muted-foreground">
            {expanded ? "اضغط لإخفاء تفاصيل التقرير" : "اضغط لعرض تفاصيل التقرير"}
          </span>
        </span>
        {expanded ? (
          <ChevronUp className="size-5 shrink-0 text-primary" aria-hidden />
        ) : (
          <ChevronDown className="size-5 shrink-0 text-primary" aria-hidden />
        )}
      </button>

      {expanded ? (
        <div className="border-t border-border p-4 sm:p-5">
          <dl className="grid gap-3 sm:grid-cols-2">
            {group.row.map((value, column) => {
              const header = table.headers[column] ?? `تفصيل ${column + 1}`;
              if (!value || value === group.id || value === group.title) return null;
              return (
                <div
                  key={column}
                  className="rounded-sm border border-border/70 bg-background/40 p-3"
                >
                  <dt className="text-xs text-muted-foreground">{header}</dt>
                  <dd className="mt-1 text-sm font-semibold">
                    <bdi>{value}</bdi>
                  </dd>
                </div>
              );
            })}
          </dl>

          {table.footer.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2 rounded-md border border-primary/30 bg-card p-4 text-sm">
              {table.footer.map((item, index) => (
                <span
                  key={index}
                  className={
                    index === 0 ? "font-black text-primary" : "rounded-sm bg-secondary px-2 py-0.5"
                  }
                >
                  <bdi>{item}</bdi>
                </span>
              ))}
            </div>
          ) : null}

          {group.details.length > 0 ? (
            <div className="mt-6 space-y-8">
              {group.details.map((detail, index) => (
                <section key={`${detail.title}-${index}`}>
                  {detail.title ? (
                    <h2 className="mb-4 text-lg font-black">{detail.title}</h2>
                  ) : null}
                  <ReportSectionTable table={detail} />
                </section>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              لا توجد أقسام تفصيلية مرتبطة بهذا التقرير حالياً.
            </p>
          )}
        </div>
      ) : null}
    </article>
  );
}

function ReportSectionTable({ table }: { table: SheetTable }) {
  const [query, setQuery] = useState("");

  return (
    <TableExplorer
      table={{ ...table, title: "" }}
      query={query}
      onQuery={setQuery}
      searchLabel="ابحث في تفاصيل التقرير"
      filters={[]}
    />
  );
}

function ReportsView({ page }: { page: SheetPage }) {
  const [expandedReport, setExpandedReport] = useState<string | null>(null);
  const reportData = groupReportSections(page.tables);

  if (!reportData) {
    return (
      <div className="mt-8 space-y-8">
        {page.tables.map((table, index) => (
          <ReportSectionTable key={`${table.title}-${index}`} table={table} />
        ))}
      </div>
    );
  }

  const { table, groups } = reportData;
  return (
    <section className="mt-8">
      {table.title ? <h2 className="mb-4 text-xl font-black">{table.title}</h2> : null}
      {groups.length > 0 ? (
        <div className="space-y-3">
          {groups.map((group) => (
            <ReportCard
              key={group.key}
              group={group}
              table={table}
              expanded={expandedReport === group.key}
              onToggle={() =>
                setExpandedReport((current) => (current === group.key ? null : group.key))
              }
            />
          ))}
        </div>
      ) : (
        <EmptyPage />
      )}
    </section>
  );
}

function ExtraPage() {
  const { data } = useSuspenseQuery(sheetQuery);
  const { index } = Route.useParams();
  const position = Number(index);
  const page = position >= 2 ? data.pages[position] : undefined;
  if (!page) return <SheetNotFound />;
  const tabs = data.pages.map((item) => item.name);
  const isReportsPage = /تقارير/.test(page.name);

  return (
    <SiteShell tabs={tabs}>
      <PageHeading page={page} />
      <StatGrid page={page} />
      {page.tables.length > 0 ? (
        isReportsPage ? (
          <ReportsView page={page} />
        ) : (
          page.tables.map((table, index) => (
            <div key={index} className="mt-8">
              <ReportSectionTable table={table} />
            </div>
          ))
        )
      ) : (
        <div className="mt-8">
          <EmptyPage />
        </div>
      )}
    </SiteShell>
  );
}
