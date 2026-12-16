import { Link, useLocation } from "@tanstack/react-router";
import { Eye } from "lucide-react";
import type { ReactNode } from "react";
import bannerAsset from "@/assets/base-banner.jpg.asset.json";
import emblemAsset from "@/assets/emblem.png.asset.json";
import { findCommandPortalIndex } from "@/lib/command-portal";
import { findRosterPageIndex, findUnitsPageIndex } from "@/lib/sheet-page-index";
import type { SheetPage } from "@/lib/sheet-parse";

const tabClass =
  "whitespace-nowrap border-b-2 border-transparent px-1 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground";
const activeTab = { className: "border-primary! text-primary!" };

export function SiteShell({ tabs, children }: { tabs: string[]; children: ReactNode }) {
  const pathname = useLocation({ select: (location) => location.pathname });
  const commandPortalIndex = findCommandPortalIndex(tabs);
  const rosterIndex = findRosterPageIndex(tabs);
  const unitsIndex = findUnitsPageIndex(tabs);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="relative isolate overflow-hidden">
          <img
            src={bannerAsset.url}
            alt="اصطفاف القوات أمام مبنى القاعدة العسكرية"
            width={1600}
            height={632}
            fetchPriority="high"
            decoding="async"
            className="absolute inset-0 -z-10 size-full scale-105 object-cover object-bottom blur-[1.5px]"
          />
          <div
            aria-hidden
            className="absolute inset-0 -z-10 bg-linear-to-t from-card via-background/20 via-35% to-background/20"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 bottom-14 -z-10 flex items-center justify-center">
            <img
              src={emblemAsset.url}
              alt="شعار وزارة الدفاع"
              width={512}
              height={512}
              className="emblem-glow size-24 sm:size-36 lg:size-44"
            />
          </div>
          <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-end gap-3 px-4 pb-3 pt-28 sm:px-6 sm:pt-48 lg:pt-60">
            <div className="flex min-w-0 items-center gap-3">
              <img src="/favicon.svg" alt="" width={40} height={40} className="size-10 shrink-0" />
              <div className="min-w-0">
                <p className="truncate text-lg font-black leading-tight">وزارة الدفاع</p>
                <p
                  className="truncate font-mono text-[11px] tracking-widest text-muted-foreground"
                  dir="ltr"
                >
                  MINISTRY OF DEFENSE
                </p>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-sm border border-primary/40 bg-card/80 px-2.5 py-1 text-xs font-semibold text-primary">
              <Eye className="size-3.5" aria-hidden />
              للعرض فقط
            </span>
          </div>
        </div>
        <nav
          aria-label="أقسام الموقع"
          className="mx-auto flex max-w-7xl gap-6 overflow-x-auto px-4 sm:px-6"
        >
          <Link
            to="/"
            activeOptions={{ exact: true, includeSearch: false }}
            activeProps={activeTab}
            className={tabClass}
            aria-current={pathname === "/" ? "page" : undefined}
          >
            {commandPortalIndex >= 0 ? tabs[commandPortalIndex] : (tabs[0] ?? "السجل")}
          </Link>
          {tabs.map((name, index) => {
            if (index === commandPortalIndex || (commandPortalIndex < 0 && index === 0)) {
              return null;
            }
            if (index === rosterIndex && commandPortalIndex >= 0) {
              return (
                <Link
                  key={`${name}-${index}`}
                  to="/roster"
                  activeOptions={{ includeSearch: false }}
                  activeProps={activeTab}
                  className={tabClass}
                >
                  {name}
                </Link>
              );
            }
            if (index === unitsIndex) {
              return (
                <Link
                  key={`${name}-${index}`}
                  to="/units"
                  activeOptions={{ includeSearch: false }}
                  activeProps={activeTab}
                  className={tabClass}
                >
                  {name}
                </Link>
              );
            }
            return (
              <Link
                key={`${name}-${index}`}
                to="/sheet/$index"
                params={{ index: String(index) }}
                activeOptions={{ includeSearch: false }}
                activeProps={activeTab}
                className={tabClass}
              >
                {name}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        يتحدّث المحتوى تلقائياً من السجل الرسمي · لا يمكن للزوار التعديل
      </footer>
    </div>
  );
}

export function PageHeading({ page }: { page: SheetPage }) {
  const parts = page.title.split("|").map((part) => part.trim());
  const heading = parts.length > 1 ? parts.slice(1).join(" | ") : page.title;
  return (
    <div className="border-s-4 border-primary ps-4">
      {parts.length > 1 ? <p className="text-sm font-semibold text-primary">{parts[0]}</p> : null}
      <h1 className="mt-1 text-2xl font-black leading-snug sm:text-3xl">{heading}</h1>
      {page.subtitle ? (
        <p
          className="mt-2 font-mono text-[11px] leading-relaxed tracking-wide text-muted-foreground sm:text-xs"
          dir="ltr"
          style={{ textAlign: "right" }}
        >
          {page.subtitle}
        </p>
      ) : null}
    </div>
  );
}

export function StatGrid({ page }: { page: SheetPage }) {
  if (page.stats.length === 0) return null;
  return (
    <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {page.stats.map((stat, index) => (
        <div key={stat.label} className="rounded-md border border-border bg-card p-4">
          <dt className="text-xs leading-relaxed text-muted-foreground">{stat.label}</dt>
          <dd
            className={`mt-2 font-black ${/^\d+$/.test(stat.value) ? "font-mono text-3xl" : "text-base"} ${index === 0 ? "text-primary" : ""}`}
          >
            <bdi>{stat.value}</bdi>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyPage() {
  return (
    <p className="rounded-md border border-border bg-card p-8 text-center text-muted-foreground">
      لا توجد بيانات في هذه الصفحة حالياً.
    </p>
  );
}
