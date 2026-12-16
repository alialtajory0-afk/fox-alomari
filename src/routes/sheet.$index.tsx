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

function RosterReportDetail({
  report,
  headers,
  rosterTable,
  onClose,
}: {
  report: string[];
  headers: string[];
  rosterTable: SheetTable | undefined;
  onClose: () => void;
}) {
  const [category, setCategory] = useState("الكل");
  const [query, setQuery] = useState("");

  const nameColumn = rosterTable?.headers.findIndex((header) => /اسم|الاسم/.test(header)) ?? -1;
  const rankColumn =
    rosterTable?.headers.findIndex((header) => /رتبة|الرتبة|رئيس|مسؤول/.test(header)) ?? -1;
  const categoryColumn =
    rosterTable?.headers.findIndex((header) => /فئة|فرقة|قسم|الوحدة/.test(header)) ?? -1;

  const categories = [
    "الكل",
    ...new Set(
      rosterTable?.rows
        .map((row) => (categoryColumn >= 0 ? row[categoryColumn] : row[0]))
        .filter((value): value is string => Boolean(value)) ?? [],
    ),
  ];

  const rows =
    rosterTable?.rows.filter((row) => {
      const rowCategory = categoryColumn >= 0 ? row[categoryColumn] : row[0];
      const inCategory = category === "الكل" || rowCategory === category;
      const needle = query.trim().toLower();
      const matches =
        needle === "" || row.some((value) => value.toLocaleLowerCase().includes(needle));
      return inCategory && matches;
    }) ?? [];

  const grouped = rows.reduce<Record<string, string[][]>>((groups, row) => {
    const group =
      categoryColumn >= 0 ? (row[categoryColumn] ?? "غير مصنف") : (row[0] ?? "غير مصنف");
    groups[group] ??= [];
    groups[group].push(row);
    return groups;
  }, {});

  return (
    <section className="mt-5">
      <button
        type="button"
        onClick={onClose}
        className="mb-4 rounded-sm border border-border px-3 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
      >
        العودة إلى سجل التقارير
      </button>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(22rem,34rem)]">
        <div className="rounded-md border border-border bg-card p-5">
          <h2 className="text-xl font-black">
            ثانيا: سجل الأفراد والفرق مرتبا حسب الفرق ومن يرأسها
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            يعرض هذا السجل الأفراد التابعين لكل فرقة ويرتب مسؤول الفرقة في مقدمة المجموعة.
          </p>
        </div>

        <dl className="rounded-md border border-border bg-card p-5">
          {report.map((value, column) => (
            <div
              key={column}
              className="grid grid-cols-[minmax(6rem,auto)_minmax(0,1fr)] gap-4 border-b border-border py-2.5 text-sm last:border-b-0"
            >
              <dt className="text-xs text-muted-foreground">{headers[column]}</dt>
              <dd className="min-w-0 text-right">
                <ReportValue header={headers[column] ?? ""} value={value} />
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {rosterTable ? (
        <div className="mt-6">
          <div className="rounded-md border border-border bg-card p-4">
            <label className="relative block">
              <span className="sr-only">ابحث في سجل الأفراد والفرق</span>
              <Search
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden
              />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="ابحث بالاسم أو الرتبة أو الفرقة"
                className="h-11 w-full rounded-md border border-input bg-background ps-10 pe-3 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
              />
            </label>

            <div className="mt-3 flex flex-wrap gap-2">
              {categories.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-pressed={category === item}
                  onClick={() => setCategory(item)}
                  className={`rounded-sm border px-3 py-1.5 text-xs font-semibold ${
                    category === item
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border hover:border-primary/60"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          {Object.entries(grouped).length > 0 ? (
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {Object.entries(grouped).map(([groupName, members]) => {
                const ordered =
                  rankColumn >= 0
                    ? [...members].sort((a, b) =>
                        /وزير|قائد|رئيس|عميد|عقيد/.test(b[rankColumn] ?? "") &&
                        !/وزير|قائد|رئيس|عميد|عقيد/.test(a[rankColumn] ?? "")
                          ? 1
                          : -1,
                      )
                    : members;
                const leader = ordered[0];

                return (
                  <section key={groupName} className="rounded-md border border-border bg-card">
                    <header className="border-b border-border px-4 py-3">
                      <h3 className="font-black text-primary">{groupName}</h3>
                      {leader ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          رئيس الفرقة:{" "}
                          <span className="font-semibold text-foreground">
                            {nameColumn >= 0 ? leader[nameColumn] : leader.join(" / ")}
                          </span>
                          {rankColumn >= 0 && leader[rankColumn] ? (
                            <bdi> — {leader[rankColumn]}</bdi>
                          ) : null}
                        </p>
                      ) : null}
                    </header>
                    <ul className="divide-y divide-border">
                      {ordered.map((member, index) => (
                        <li key={index} className="grid gap-1 px-4 py-3 text-sm sm:grid-cols-2">
                          <bdi className="font-semibold">
                            {nameColumn >= 0 ? member[nameColumn] : member.join(" / ")}
                          </bdi>
                          <span className="text-xs text-muted-foreground sm:text-right">
                            {rankColumn >= 0 ? member[rankColumn] : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              لا توجد أسماء مطابقة لهذا البحث.
            </p>
          )}
        </div>
      ) : (
        <p className="mt-4 rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          لا يتوفر جدول أفراد في بيانات السجل الحالية.
        </p>
      )}
    </section>
  );
}

function ReportExplorer({
  table,
  rosterTable,
}: {
  table: SheetTable;
  rosterTable: SheetTable | undefined;
}) {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Record<number, string>>({});
  const [selectedReport, setSelectedReport] = useState<number | null>(null);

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
      ) : selectedReport !== null && visible[selectedReport] ? (
        <RosterReportDetail
          report={visible[selectedReport]}
          headers={table.headers}
          rosterTable={rosterTable}
          onClose={() => setSelectedReport(null)}
        />
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((row, rowIndex) => {
            const titleIndex = table.headers.findIndex((header) => header !== "#");
            const titleColumn = titleIndex >= 0 ? titleIndex : 0;
            const title = row[titleColumn] || "تقرير";

            return (
              <li key={rowIndex}>
                <button
                  type="button"
                  onClick={() => setSelectedReport(rowIndex)}
                  className="h-full w-full rounded-md border border-border bg-card p-4 text-start transition-colors hover:border-primary/60"
                  aria-label={`فتح ${title}`}
                >
                  <span className="block">
                    <span className="flex items-start justify-between gap-3 border-b border-border pb-3">
                      <h3 className="text-base font-black leading-relaxed">{title}</h3>
                      {table.headers[titleColumn] ? (
                        <span className="shrink-0 rounded-sm bg-accent px-2 py-0.5 text-xs text-primary">
                          {table.headers[titleColumn]}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-3 grid gap-2.5">
                      {row.map((value, column) => {
                        if (column === titleColumn || table.headers[column] === "#") return null;
                        return (
                          <span
                            key={column}
                            className="grid grid-cols-[minmax(4rem,auto)_minmax(0,1fr)] gap-3 text-sm"
                          >
                            <span className="text-xs text-muted-foreground">
                              {table.headers[column]}
                            </span>
                            <span className="min-w-0 text-right">
                              <ReportValue header={table.headers[column] ?? ""} value={value} />
                            </span>
                          </span>
                        );
                      })}
                    </span>
                  </span>
                </button>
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
  const rosterTable = data.pages[0]?.tables[0];

  return (
    <SiteShell tabs={tabs}>
      <PageHeading page={page} />
      <StatGrid page={page} />
      {page.tables.length > 0 ? (
        page.tables.map((table, i) => (
          <div key={i} className="mt-8">
            <ReportExplorer table={table} rosterTable={rosterTable} />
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
