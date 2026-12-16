import type { SheetTable } from "./sheet-parse";

export type ReportGroup = {
  key: string;
  row: string[];
  id: string;
  title: string;
  details: SheetTable[];
};

function isReportTable(table: SheetTable) {
  return (
    /سجل التقارير المعتمدة/.test(table.title) ||
    table.headers.some((header) => /رقم التقرير/.test(header))
  );
}

export function groupReportSections(
  tables: SheetTable[],
): { table: SheetTable; groups: ReportGroup[] } | null {
  const tableIndex = tables.findIndex(isReportTable);
  if (tableIndex < 0) return null;

  const table = tables[tableIndex];
  if (!table) return null;
  const idColumn = table.headers.findIndex((header) => /رقم التقرير|كود التقرير/.test(header));
  const titleColumn = table.headers.findIndex((header) => /اسم التقرير|عنوان التقرير/.test(header));
  const groups: ReportGroup[] = table.rows.map((row, index) => {
    const id =
      (idColumn >= 0 ? row[idColumn] : undefined) ??
      row.find((cell) => /^MOD-REP-/i.test(cell)) ??
      `report-${index + 1}`;
    return {
      key: id,
      row,
      id,
      title: (titleColumn >= 0 ? row[titleColumn] : undefined) ?? id,
      details: [],
    };
  });
  if (groups.length === 0) return { table, groups };

  const byId = new Map(groups.map((group) => [group.id, group]));
  let activeGroup = groups[0];

  for (const section of tables.slice(tableIndex + 1)) {
    const sectionText = `${section.title} ${section.headers.join(" ")} ${section.rows.flat().join(" ")}`;
    const explicitGroup = groups.find((group) => {
      if (group.id.startsWith("report-")) return false;
      if (sectionText.includes(group.id)) return true;
      const reportNumber = /(?:التقرير|report)\s*(?:رقم|no\.?)?\s*0*(\d+)/i.exec(
        section.title,
      )?.[1];
      return reportNumber !== undefined && group.id.match(/\d+$/)?.[0] === reportNumber;
    });

    if (explicitGroup) activeGroup = explicitGroup;
    const target = explicitGroup ?? activeGroup;
    if (target && byId.has(target.id)) target.details.push(section);
  }

  return { table, groups };
}
