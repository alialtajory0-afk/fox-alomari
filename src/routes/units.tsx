import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  applicationStatusDotTone,
  applicationStatusTone,
  isApplicationStatusHeader,
} from "@/lib/unit-application-status";

import { SheetError, SheetNotFound } from "@/components/sheet-states";
import { EmptyPage, PageHeading, SiteShell, StatGrid } from "@/components/site-shell";
import { TableExplorer } from "@/components/table-explorer";
import { findUnitsPageIndex } from "@/lib/sheet-page-index";
import { sheetQuery } from "@/lib/sheet-query";

const title = "رموز الوحدات التخصصية | وزارة الدفاع";
const description =
  "دليل الوحدات التخصصية وأكواد الديسباتش الميدانية ورموز النداء والقنوات اللاسلكية.";

export const Route = createFileRoute("/units")({
  validateSearch: z.object({
    q: z.string().optional(),
    unit: z.string().optional(),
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
  component: UnitsPage,
  errorComponent: SheetError,
  notFoundComponent: SheetNotFound,
});

function UnitsPage() {
  const { data } = useSuspenseQuery(sheetQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tabs = data.pages.map((page) => page.name);
  const pageIndex = findUnitsPageIndex(tabs);
  const page = data.pages[pageIndex >= 0 ? pageIndex : 1];
  const units = page?.tables[0];
  const codes = page?.tables[1];

  const update = (patch: { q?: string | undefined; unit?: string | undefined }) =>
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });

  return (
    <SiteShell tabs={tabs}>
      {page && units ? (
        <>
          <PageHeading page={page} />
          <StatGrid page={page} />

          <section className="mt-8">
            {units.title ? <h2 className="mb-1 text-lg font-black">{units.title}</h2> : null}
            {codes ? (
              <p className="mb-4 text-sm text-muted-foreground">
                اضغط على أي وحدة لعرض أكوادها في الجدول أسفل الصفحة.
              </p>
            ) : null}
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {units.rows.map((row) => {
                const offset = units.headers[0] === "#" ? 1 : 0;
                const code = row[offset] ?? "";
                const selected = search.unit === code;
                const count = codes?.rows.filter((item) => item[0] === code).length ?? 0;
                const applicationColumn = units.headers.findIndex(isApplicationStatusHeader);
                const applicationHeader =
                  applicationColumn >= 0 ? units.headers[applicationColumn] : "";
                const applicationStatus =
                  applicationColumn >= 0 ? row[applicationColumn] : undefined;
                return (
                  <li key={code}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        update({ unit: selected ? undefined : code });
                        if (!selected)
                          document.getElementById("codes")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className={`h-full w-full rounded-md border bg-card p-4 text-start transition-colors hover:border-primary/60 ${
                        selected ? "border-primary" : "border-border"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-3">
                        <bdi className="rounded-sm bg-accent px-2 py-0.5 font-mono text-sm font-semibold text-primary">
                          {code}
                        </bdi>
                        <span className="flex flex-wrap items-center justify-end gap-2">
                          {applicationStatus ? (
                            <span
                              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-semibold ${applicationStatusTone(applicationStatus)}`}
                            >
                              <span
                                className={`size-1.5 rounded-full ${applicationStatusDotTone(applicationStatus)}`}
                                aria-hidden
                              />
                              {applicationHeader}: {applicationStatus}
                            </span>
                          ) : null}
                          {count > 0 ? (
                            <span className="text-xs text-muted-foreground">
                              <span className="font-mono font-semibold text-foreground">
                                {count}
                              </span>{" "}
                              كود
                            </span>
                          ) : null}
                        </span>
                      </span>
                      <span className="mt-3 block text-lg font-black">{row[offset + 1]}</span>
                      <bdi className="block text-right text-xs text-muted-foreground">
                        {row[offset + 2]}
                      </bdi>
                      <span className="mt-3 block space-y-1.5 border-t border-border pt-3 text-sm">
                        {row.slice(offset + 3).map((value, index) => {
                          const column = offset + 3 + index;
                          if (column === applicationColumn) return null;
                          return (
                            <span key={index} className="block">
                              <span className="block text-xs text-muted-foreground">
                                {units.headers[offset + 3 + index]}
                              </span>
                              <bdi className="block text-right leading-relaxed">{value}</bdi>
                            </span>
                          );
                        })}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {codes ? (
            <div id="codes" className="mt-10 scroll-mt-6">
              <TableExplorer
                table={codes}
                query={search.q ?? ""}
                onQuery={(value) => update({ q: value || undefined })}
                searchLabel="ابحث بالكود أو المهمة أو رمز النداء"
                filters={[{ column: 0, value: search.unit, onChange: (unit) => update({ unit }) }]}
              />
            </div>
          ) : null}
        </>
      ) : (
        <EmptyPage />
      )}
    </SiteShell>
  );
}
