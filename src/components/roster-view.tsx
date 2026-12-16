import { EmptyPage, PageHeading, SiteShell, StatGrid } from "@/components/site-shell";
import { TableExplorer } from "@/components/table-explorer";
import type { SheetPage } from "@/lib/sheet-parse";

export type RosterSearch = {
  q?: string | undefined;
  cat?: string | undefined;
  status?: string | undefined;
};

export function RosterView({
  page,
  tabs,
  search,
  onSearchChange,
}: {
  page: SheetPage | undefined;
  tabs: string[];
  search: RosterSearch;
  onSearchChange: (patch: RosterSearch) => void;
}) {
  const table = page?.tables[0];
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
              onQuery={(value) => onSearchChange({ q: value || undefined })}
              searchLabel="ابحث بالاسم أو الكود أو الرتبة"
              filters={[
                {
                  column: column("الفئة", 4),
                  value: search.cat,
                  onChange: (cat) => onSearchChange({ cat }),
                },
                {
                  column: column("حالة", 5),
                  value: search.status,
                  onChange: (status) => onSearchChange({ status }),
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
