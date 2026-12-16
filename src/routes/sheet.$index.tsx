import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search, X } from "lucide-react";

import { SheetError, SheetNotFound } from "@/components/sheet-states";
import { EmptyPage, PageHeading, SiteShell, StatGrid } from "@/components/site-shell";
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

function ReportValue({ header, value }: { header: string; value: string }) {
  if (!value || value === "—") return <span className="text-muted-foreground/50">—</span>;

  if (header.includes("حالة") || header.includes("الحالة")) {
    const good = /نشط|جاهز|مفعل|مكتمل|تم/.test(value) && !value.includes("غير");
    return (
      <span
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-sm border px-2 py-0.5 text-xs font-semibold ${
          good ? "border-success/40 text-success" : "border-destructive/40 text-destructive"
        }`}
      >
        <span
          className={`size-1.5 rounded-full ${good ? "bg-success" : "bg-destructive"}`}
          aria-hidden
        />
        {value}
      </span>
    );
  }

  const parts = value.split(" | ");
  if (parts.length === 2) {
    return (
      <span className="block">
        <span className="block font-semibold">{parts[1]}</span>
        <bdi className="block text-right text-xs text-muted-foreground">{parts[0]}</bdi>
      </span>
    );
  }

  return <bdi>{value}</bdi>;
}

function ReportExplorer({ table }: { table: SheetTable }) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<number, string>>({});

  const filterColumns = table.headers
    .map((header, column) => {
      const options = [
        ...new Set(
          table.rows.map((row) => row[column] ?? "").filter((value) => value && value !== "—"),
        ),
      ];
      return { column, header, options };
    })
    .filter(
      ({ header, options }) =>
        options.length >= 2 && options.length <= 8 && /حالة|الحالة|نوع|فئة|قسم|تصنيف/.test(header),
    );

  const needle = query.trim().toLowerCase();
  const visible = table.rows.filter(
    (row) =>
      Object.entries(filters).every(([column, value]) => (row[Number(column)] ?? "") === value) &&
      (needle === "" || row.some((cell) => cell.toLowerCase().includes(needle))),
  );
  const active = needle !== "" || Object.keys(filters).length > 0;

  const clearFilters = () => {
    setQuery("");
    setFilters({});
  };

  return (
    <section>
      {table.title ? <h2 className="mb-4 text-xl font-black">{table.title}</h2> : null}

      <div className="rounded-md border border-border bg-card p-4">
        <label className="relative block">
          <span className="sr-only">ابحث في تقرير المؤولين</span>
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="ابحث في التقرير"
            className="h-11 w-full rounded-md border border-input bg-background ps-10 pe-3 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>

        {filterColumns.map(({ column, header, options }) => (
          <div
            key={column}
            className="mt-3 flex flex-wrap items-center gap-2"
            role="group"
            aria-label={header}
          >
            <span className="text-xs text-muted-foreground">{header}:</span>
            {options.map((option) => {
              const selected = filters[column] === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() =>
                    setFilters((current) =>
                      selected
                        ? Object.fromEntries(
                            Object.entries(current).filter(([key]) => Number(key) !== column),
                          )
                        : { ...current, [column]: option },
                    )
                  }
                  className={`rounded-sm border px-2.5 py-1 text-xs font-semibold transition-colors ${
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-foreground hover:border-primary/60"
                  }`}
                >
                  <bdi>{option}</bdi>
                </button>
              );
            })}
          </div>
        ))}

        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <p aria-live="polite">
            يظهر <span className="font-mono font-semibold text-foreground">{visible.length}</span>{" "}
            من <span className="font-mono font-semibold text-foreground">{table.rows.length}</span>
          </p>
          {active ? (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              <X className="size-3.5" aria-hidden />
              مسح التصفية
            </button>
          ) : null}
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="mt-4 rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          لا توجد نتائج مطابقة.
        </p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((row, rowIndex) => {
            const titleIndex = table.headers.findIndex((header) => header !== "#");
            const titleColumn = titleIndex >= 0 ? titleIndex : 0;
            const title = row[titleColumn] || "تقرير";

            return (
              <li
                key={rowIndex}
                className="h-full rounded-md border border-border bg-card p-4 transition-colors hover:border-primary/60"
              >
                <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
                  <h3 className="text-base font-black leading-relaxed">{title}</h3>
                  {table.headers[titleColumn] ? (
                    <span className="shrink-0 rounded-sm bg-accent px-2 py-0.5 text-xs text-primary">
                      {table.headers[titleColumn]}
                    </span>
                  ) : null}
                </div>
                <dl className="mt-3 grid gap-2.5">
                  {row.map((value, column) => {
                    if (column === titleColumn || table.headers[column] === "#") return null;
                    return (
                      <div
                        key={column}
                        className="grid grid-cols-[minmax(4rem,auto)_minmax(0,1fr)] gap-3 text-sm"
                      >
                        <dt className="text-xs text-muted-foreground">{table.headers[column]}</dt>
                        <dd className="min-w-0 text-right">
                          <ReportValue header={table.headers[column] ?? ""} value={value} />
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </li>
            );
          })}
        </ul>
      )}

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

  return (
    <SiteShell tabs={tabs}>
      <PageHeading page={page} />
      <StatGrid page={page} />
      {page.tables.length > 0 ? (
        page.tables.map((table, i) => (
          <div key={i} className="mt-8">
            <ReportExplorer table={table} />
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
