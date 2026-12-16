import { useState } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, FileCheck2, Radio, Shield, UsersRound } from "lucide-react";
import { z } from "zod";

import { SheetError, SheetNotFound } from "@/components/sheet-states";
import { EmptyPage, PageHeading, SiteShell, StatGrid } from "@/components/site-shell";
import { TableExplorer } from "@/components/table-explorer";
import portalEmblem from "@/assets/emblem.png.asset.json";
import { findCommandPortalIndex } from "@/lib/command-portal";
import type { SheetPage, SheetTable } from "@/lib/sheet-parse";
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
  head: ({ loaderData }) => {
    const portalIndex = findCommandPortalIndex(loaderData?.pages.map((page) => page.name) ?? []);
    const pageTitle =
      portalIndex >= 0 ? `${loaderData?.pages[portalIndex]?.name} | وزارة الدفاع` : title;
    const pageDescription =
      portalIndex >= 0 ? "بوابة القيادة والديوان الرسمية لوزارة الدفاع." : description;
    return {
      meta: [
        { title: pageTitle },
        { name: "description", content: pageDescription },
        { property: "og:title", content: pageTitle },
        { property: "og:description", content: pageDescription },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: RosterPage,
  errorComponent: SheetError,
  notFoundComponent: SheetNotFound,
});

function portalIcon(name: string) {
  if (/وحدات|رموز/.test(name)) return Radio;
  if (/تقرير|تقارير/.test(name)) return FileCheck2;
  if (/سجل|أفراد|قوات/.test(name)) return UsersRound;
  return Shield;
}

function PortalTable({ table }: { table: SheetTable }) {
  const [query, setQuery] = useState("");
  return (
    <TableExplorer
      table={table}
      query={query}
      onQuery={setQuery}
      searchLabel={`ابحث في ${table.title || "بيانات البوابة"}`}
      filters={[]}
    />
  );
}

function PortalPage({
  page,
  pages,
  portalIndex,
}: {
  page: SheetPage;
  pages: SheetPage[];
  portalIndex: number;
}) {
  const heading =
    page.title
      .split("|")
      .map((part) => part.trim())
      .filter(Boolean)
      .at(-1) || page.name;
  const destinations = pages
    .map((item, index) => ({ page: item, index }))
    .filter(({ index }) => index !== portalIndex);

  return (
    <div className="space-y-10">
      <section className="relative isolate overflow-hidden rounded-xl border border-primary/30 bg-card shadow-[0_24px_70px_-38px_rgba(0,0,0,0.9)]">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-linear-to-br from-primary/10 via-transparent to-transparent"
        />
        <div
          aria-hidden
          className="absolute -end-24 -top-32 -z-10 size-96 rounded-full border border-primary/10"
        />
        <div
          aria-hidden
          className="absolute -end-10 -top-16 -z-10 size-64 rounded-full border border-primary/10"
        />
        <img
          src={portalEmblem.url}
          alt=""
          width={512}
          height={512}
          className="pointer-events-none absolute -end-5 top-1/2 -z-10 size-48 -translate-y-1/2 opacity-[0.08] sm:end-12 sm:size-72"
        />
        <div className="max-w-4xl px-6 py-10 sm:px-10 sm:py-14 lg:px-14 lg:py-16">
          <div className="inline-flex items-center gap-2 rounded-sm border border-primary/30 bg-background/70 px-3 py-1.5 text-xs font-bold tracking-wide text-primary">
            <Shield className="size-4" aria-hidden />
            وزارة الدفاع · للعرض فقط
          </div>
          <p className="mt-7 text-sm font-semibold text-primary">المنصة الرسمية</p>
          <h1 className="mt-2 text-3xl font-black leading-tight sm:text-5xl lg:text-6xl">
            {heading}
          </h1>
          <p className="mt-5 max-w-2xl text-sm leading-8 text-muted-foreground sm:text-base">
            {page.subtitle ||
              "بوابة موحّدة للاطلاع على بيانات القيادة والديوان وأقسام الموقع، بتجربة واضحة ومنظمة على جميع الأجهزة."}
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#portal-sections"
              className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-3 text-sm font-black text-primary-foreground transition-colors hover:bg-primary/90"
            >
              استعراض الأقسام
              <ArrowLeft className="size-4" aria-hidden />
            </a>
            <span className="inline-flex items-center rounded-sm border border-border bg-background/50 px-4 py-3 text-xs text-muted-foreground">
              تحديث تلقائي من السجل الرسمي
            </span>
          </div>
        </div>
        <div
          className="absolute bottom-0 end-0 h-1 w-2/5 bg-linear-to-l from-primary/80 to-transparent"
          aria-hidden
        />
      </section>

      {page.stats.length > 0 ? <StatGrid page={page} /> : null}

      <section id="portal-sections" className="scroll-mt-6">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-primary">الوصول السريع</p>
            <h2 className="mt-1 text-2xl font-black">أقسام البوابة</h2>
          </div>
          <span className="hidden text-xs text-muted-foreground sm:block">
            اختر القسم للاطلاع على بياناته
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {destinations.map(({ page: destination, index }) => {
            const Icon = portalIcon(destination.name);
            const rowCount = destination.tables.reduce(
              (total, table) => total + table.rows.length,
              0,
            );
            const summary =
              destination.subtitle ||
              (rowCount > 0
                ? `${rowCount} سجل متاح للعرض`
                : "عرض البيانات والمعلومات الخاصة بهذا القسم");
            const content = (
              <>
                <span className="flex items-start justify-between gap-4">
                  <span className="grid size-12 shrink-0 place-items-center rounded-md border border-primary/25 bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" aria-hidden />
                  </span>
                  <ArrowLeft
                    className="mt-1 size-4 text-muted-foreground transition-transform group-hover:-translate-x-1 group-hover:text-primary"
                    aria-hidden
                  />
                </span>
                <span className="mt-5 block text-lg font-black">{destination.name}</span>
                <span className="mt-2 block text-sm leading-7 text-muted-foreground">
                  {summary}
                </span>
                {rowCount > 0 ? (
                  <span className="mt-4 inline-flex rounded-sm bg-secondary px-2.5 py-1 text-xs text-secondary-foreground">
                    {rowCount} سجل
                  </span>
                ) : null}
              </>
            );
            const className =
              "group min-h-48 rounded-md border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg hover:shadow-black/10";

            return /رموز الوحدات|الوحدات التخصصية/.test(destination.name) ? (
              <Link key={`${destination.name}-${index}`} to="/units" className={className}>
                {content}
              </Link>
            ) : (
              <Link
                key={`${destination.name}-${index}`}
                to="/sheet/$index"
                params={{ index: String(index) }}
                className={className}
              >
                {content}
              </Link>
            );
          })}
        </div>
      </section>

      {page.tables.length > 0 ? (
        <section className="space-y-8">
          <div>
            <p className="text-xs font-bold text-primary">من سجل البوابة</p>
            <h2 className="mt-1 text-2xl font-black">آخر البيانات والإعلانات</h2>
          </div>
          {page.tables.map((table, index) => (
            <PortalTable key={`${table.title}-${index}`} table={table} />
          ))}
        </section>
      ) : null}
    </div>
  );
}

function RosterPage() {
  const { data } = useSuspenseQuery(sheetQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const tabs = data.pages.map((page) => page.name);
  const portalIndex = findCommandPortalIndex(tabs);
  const page = data.pages[0];
  const table = page?.tables[0];

  if (portalIndex >= 0) {
    const portalPage = data.pages[portalIndex];
    if (!portalPage) return <SheetNotFound />;
    return (
      <SiteShell tabs={tabs}>
        <PortalPage page={portalPage} pages={data.pages} portalIndex={portalIndex} />
      </SiteShell>
    );
  }

  const update = (patch: {
    q?: string | undefined;
    cat?: string | undefined;
    status?: string | undefined;
  }) =>
    void navigate({
      to: ".",
      search: (prev) => ({ ...prev, ...patch }),
      replace: true,
      resetScroll: false,
    });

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
                {
                  column: column("الفئة", 4),
                  value: search.cat,
                  onChange: (cat) => update({ cat }),
                },
                {
                  column: column("حالة", 5),
                  value: search.status,
                  onChange: (status) => update({ status }),
                },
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
