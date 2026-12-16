// Turns the raw cells of one spreadsheet tab into titles, summary figures and tables.
// It reads the layout (title rows, a labels/values pair, header rows, total rows)
// instead of fixed positions, so rows and columns added in the sheet show up on the site.

export type SheetStat = { label: string; value: string };

export type SheetTable = {
  title: string;
  headers: string[];
  rows: string[][];
  footer: string[];
};

export type SheetPage = {
  name: string;
  title: string;
  subtitle: string;
  stats: SheetStat[];
  tables: SheetTable[];
};

export type SheetData = { pages: SheetPage[] };

const TOTAL_PREFIX = "المجموع";

const filled = (row: string[]) => row.filter((cell) => cell !== "");

function lastFilledIndex(row: string[]) {
  for (let i = row.length - 1; i >= 0; i--) {
    if ((row[i] ?? "") !== "") return i;
  }
  return -1;
}

export function parseSheet(name: string, raw: unknown[][]): SheetPage {
  const rows = raw.map((row) => row.map((cell) => String(cell ?? "").trim()));
  const page: SheetPage = { name, title: "", subtitle: "", stats: [], tables: [] };
  let pendingTitle = "";
  let i = 0;

  while (i < rows.length) {
    const row = rows[i] ?? [];
    const cells = filled(row);

    if (cells.length === 0) {
      i++;
      continue;
    }

    if (cells.length === 1) {
      const text = cells[0] ?? "";
      const beforeContent = page.tables.length === 0 && page.stats.length === 0;
      if (!page.title) page.title = text;
      else if (!page.subtitle && beforeContent) page.subtitle = text;
      else pendingTitle = text;
      i++;
      continue;
    }

    const next = rows[i + 1] ?? [];
    const after = rows[i + 2] ?? [];
    const first = row.findIndex((cell) => cell !== "");
    const hasGaps = lastFilledIndex(row) - first + 1 > cells.length;
    const isStats =
      page.tables.length === 0 &&
      page.stats.length === 0 &&
      filled(next).length > 1 &&
      (hasGaps || filled(after).length === 0);

    if (isStats) {
      row.forEach((label, column) => {
        const value = next[column] ?? "";
        if (label && value) page.stats.push({ label, value });
      });
      i += 2;
      continue;
    }

    const headers = row.slice(0, lastFilledIndex(row) + 1);
    const table: SheetTable = { title: pendingTitle, headers, rows: [], footer: [] };
    pendingTitle = "";
    i++;

    while (i < rows.length) {
      const current = rows[i] ?? [];
      const currentCells = filled(current);
      if (currentCells.length <= 1) break;
      if ((current[0] ?? "").startsWith(TOTAL_PREFIX)) {
        table.footer = currentCells;
        i++;
        break;
      }
      table.rows.push(headers.map((_, column) => current[column] ?? ""));
      i++;
    }

    page.tables.push(table);
  }

  return page;
}
