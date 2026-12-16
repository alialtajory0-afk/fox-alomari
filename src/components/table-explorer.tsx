import { Search, X } from "lucide-react";
import type { SheetTable } from "@/lib/sheet-parse";

export type ColumnFilter = {
  column: number;
  value: string | undefined;
  onChange: (value: string | undefined) => void;
};

const CODE = /^(DOD|TAC)-[A-Z0-9]+$/;
const isStatusHeader = (header: string) => header.includes("حالة") || header.includes("الحالة");
const isGood = (value: string) => !value.includes("غير") && /نشط|جاهز|مفعل|موثق|معتمد/.test(value);

function Cell({ header, value }: { header: string; value: string }) {
  if (value === "" || value === "—") return <span className="text-muted-foreground/50">—</span>;
  if (isStatusHeader(header)) {
    const good = isGood(value);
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
  if (CODE.test(value)) {
    return (
      <bdi className="whitespace-nowrap rounded-sm bg-accent px-2 py-0.5 font-mono text-xs font-semibold text-primary">
        {value}
      </bdi>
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

export function TableExplorer({
  table,
  query,
  onQuery,
  filters,
  searchLabel,
}: {
  table: SheetTable;
  query: string;
  onQuery: (value: string) => void;
  filters: ColumnFilter[];
  searchLabel: string;
}) {
  const needle = query.trim().toLowerCase();
  const visible = table.rows.filter(
    (row) =>
      filters.every((filter) => !filter.value || (row[filter.column] ?? "") === filter.value) &&
      (needle === "" || row.some((cell) => cell.toLowerCase().includes(needle))),
  );
  const active = needle !== "" || filters.some((filter) => filter.value);

  return (
    <section>
      {table.title ? <h2 className="mb-4 text-lg font-black">{table.title}</h2> : null}

      <div className="rounded-md border border-border bg-card p-4">
        <label className="relative block">
          <span className="sr-only">{searchLabel}</span>
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <input
            type="search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder={searchLabel}
            className="h-11 w-full rounded-md border border-input bg-background ps-10 pe-3 text-sm outline-hidden placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
          />
        </label>

        {filters.map((filter) => {
          const header = table.headers[filter.column] ?? "";
          const options = [...new Set(table.rows.map((row) => row[filter.column] ?? ""))].filter(
            (option) => option !== "" && option !== "—",
          );
          if (options.length < 2) return null;
          return (
            <div
              key={filter.column}
              className="mt-3 flex flex-wrap items-center gap-2"
              role="group"
              aria-label={header}
            >
              <span className="text-xs text-muted-foreground">{header}:</span>
              {options.map((option) => {
                const selected = filter.value === option;
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => filter.onChange(selected ? undefined : option)}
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
          );
        })}

        <div className="mt-3 flex items-center justify-between gap-3 text-xs text-muted-foreground">
          <p aria-live="polite">
            يظهر <span className="font-mono font-semibold text-foreground">{visible.length}</span>{" "}
            من <span className="font-mono font-semibold text-foreground">{table.rows.length}</span>
          </p>
          {active ? (
            <button
              type="button"
              onClick={() => {
                onQuery("");
                filters.forEach((filter) => filter.onChange(undefined));
              }}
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
        <>
          <div className="mt-4 hidden overflow-x-auto rounded-md border border-border md:block">
            <table className="w-full text-sm">
              <thead className="bg-secondary text-xs text-muted-foreground">
                <tr>
                  {table.headers.map((header, index) => (
                    <th key={index} scope="col" className="px-3 py-3 text-start font-semibold">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    className="border-t border-border bg-card transition-colors hover:bg-accent/60"
                  >
                    {row.map((value, index) => (
                      <td key={index} className="px-3 py-2.5 align-middle">
                        <Cell header={table.headers[index] ?? ""} value={value} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="mt-4 space-y-3 md:hidden">
            {visible.map((row, rowIndex) => (
              <li key={rowIndex} className="rounded-md border border-border bg-card p-4">
                <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
                  {row.map((value, index) => {
                    const header = table.headers[index] ?? "";
                    if (header === "#") return null;
                    return (
                      <div key={index} className="col-span-2 grid grid-cols-subgrid items-start">
                        <dt className="text-xs text-muted-foreground">{header}</dt>
                        <dd className="min-w-0">
                          <Cell header={header} value={value} />
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </li>
            ))}
          </ul>
        </>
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
