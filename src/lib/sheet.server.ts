import { parseSheet, type SheetData } from "./sheet-parse";

const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_sheets/v4";
const SPREADSHEET_ID = "1XTrOURmZh8YB_8TX_zLHnUG06pUYgcykI2_mERcrC-I";
// Google allows 60 reads a minute, so visitors share one copy for a short while.
const CACHE_MS = 60_000;

let cache: { at: number; data: SheetData } | null = null;

async function gatewayGet(path: string, lovableKey: string, sheetsKey: string) {
  const response = await fetch(`${GATEWAY_URL}${path}`, {
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": sheetsKey,
    },
  });
  if (!response.ok) {
    const body = await response.text();
    console.error(`Google Sheets request failed [${response.status}]: ${body}`);
    throw new Error(`Google Sheets request failed [${response.status}]`);
  }
  return (await response.json()) as unknown;
}

async function gatewayPost(path: string, lovableKey: string, sheetsKey: string, body: unknown) {
  const response = await fetch(`${GATEWAY_URL}${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": sheetsKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const text = await response.text();
    console.error(`Google Sheets write failed [${response.status}]: ${text}`);
    throw new Error(`Google Sheets write failed [${response.status}]`);
  }
  return (await response.json()) as unknown;
}

async function gatewayPut(path: string, lovableKey: string, sheetsKey: string, body: unknown) {
  const response = await fetch(`${GATEWAY_URL}${path}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${lovableKey}`,
      "X-Connection-Api-Key": sheetsKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const text = await response.text();
    console.error(`Google Sheets write failed [${response.status}]: ${text}`);
    throw new Error(`Google Sheets write failed [${response.status}]`);
  }
  return (await response.json()) as unknown;
}

export type ReportEditorRecord = {
  username: string;
  name: string;
  salt: string;
  hash: string;
  permission: "تعديل تقاريره فقط";
};

export async function ensureReportEditorsSheet(
  lovableKey: string | undefined,
  sheetsKey: string | undefined,
) {
  if (!lovableKey || !sheetsKey) throw new Error("Google Sheets connection is not configured");
  const meta = (await gatewayGet(
    `/spreadsheets/${SPREADSHEET_ID}?fields=sheets.properties(sheetId,title)`,
    lovableKey,
    sheetsKey,
  )) as Meta;
  const existing = meta.sheets?.find((sheet) =>
    /صلاحيات محرري التقارير/.test(sheet.properties?.title ?? ""),
  );
  if (!existing) {
    await gatewayPost(`/spreadsheets/${SPREADSHEET_ID}:batchUpdate`, lovableKey, sheetsKey, {
      requests: [
        {
          addSheet: {
            properties: {
              title: "صلاحيات محرري التقارير",
              hidden: true,
              gridProperties: { rowCount: 100, columnCount: 5 },
            },
          },
        },
      ],
    });
  }
  const range = encodeURIComponent("'صلاحيات محرري التقارير'");
  await gatewayPut(
    `/spreadsheets/${SPREADSHEET_ID}/values/${range}?valueInputOption=RAW`,
    lovableKey,
    sheetsKey,
    {
      range: "'صلاحيات محرري التقارير'",
      majorDimension: "ROWS",
      values: [["اسم المستخدم", "الاسم", "Salt", "Password Hash", "الصلاحية"]],
    },
  );
}

export async function readReportEditorRecords(
  lovableKey: string | undefined,
  sheetsKey: string | undefined,
) {
  if (!lovableKey || !sheetsKey) throw new Error("Google Sheets connection is not configured");
  const meta = (await gatewayGet(
    `/spreadsheets/${SPREADSHEET_ID}?fields=sheets.properties(title)`,
    lovableKey,
    sheetsKey,
  )) as Meta;
  const sheetName = meta.sheets?.find((sheet) =>
    /صلاحيات محرري التقارير/.test(sheet.properties?.title ?? ""),
  )?.properties?.title;
  if (!sheetName) return [] as ReportEditorRecord[];
  const range = encodeURIComponent(`'${sheetName.replaceAll("'", "''")}'`);
  const values = (await gatewayGet(
    `/spreadsheets/${SPREADSHEET_ID}/values/${range}?majorDimension=ROWS`,
    lovableKey,
    sheetsKey,
  )) as { values?: unknown[][] };
  return (values.values ?? []).slice(1).flatMap((row) => {
    const username = String(row[0] ?? "")
      .trim()
      .toLowerCase();
    if (!username) return [];
    return [
      {
        username,
        name: String(row[1] ?? "").trim(),
        salt: String(row[2] ?? "").trim(),
        hash: String(row[3] ?? "").trim(),
        permission: "تعديل تقاريره فقط" as const,
      },
    ];
  });
}

export async function writeReportEditorRecords(
  lovableKey: string | undefined,
  sheetsKey: string | undefined,
  records: ReportEditorRecord[],
) {
  await ensureReportEditorsSheet(lovableKey, sheetsKey);
  const range = encodeURIComponent("'صلاحيات محرري التقارير'");
  return gatewayPut(
    `/spreadsheets/${SPREADSHEET_ID}/values/${range}?valueInputOption=RAW`,
    lovableKey,
    sheetsKey,
    {
      range: "'صلاحيات محرري التقارير'",
      majorDimension: "ROWS",
      values: [
        ["اسم المستخدم", "الاسم", "Salt", "Password Hash", "الصلاحية"],
        ...records.map((record) => [
          record.username,
          record.name,
          record.salt,
          record.hash,
          record.permission,
        ]),
      ],
    },
  );
}

export async function appendReportRow(
  lovableKey: string | undefined,
  sheetsKey: string | undefined,
  pageName: string,
  values: string[],
) {
  if (!lovableKey || !sheetsKey) throw new Error("Google Sheets connection is not configured");
  const range = encodeURIComponent(`'${pageName.replaceAll("'", "''")}'!A:Z`);
  return gatewayPost(
    `/spreadsheets/${SPREADSHEET_ID}/values/${range}:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    lovableKey,
    sheetsKey,
    { range: `'${pageName}'!A:Z`, majorDimension: "ROWS", values: [values] },
  );
}

type Meta = { sheets?: { properties?: { title?: string; hidden?: boolean } }[] };
type Batch = { valueRanges?: { values?: unknown[][] }[] };

export async function loadSheet(
  lovableKey: string | undefined,
  sheetsKey: string | undefined,
): Promise<SheetData> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  if (!lovableKey || !sheetsKey) throw new Error("Google Sheets connection is not configured");

  try {
    const meta = (await gatewayGet(
      `/spreadsheets/${SPREADSHEET_ID}?fields=sheets.properties(title,hidden)`,
      lovableKey,
      sheetsKey,
    )) as Meta;
    const names = (meta.sheets ?? [])
      .filter((sheet) => !sheet.properties?.hidden)
      .map((sheet) => sheet.properties?.title ?? "")
      .filter((title) => title !== "");

    const params = new URLSearchParams();
    for (const title of names) params.append("ranges", `'${title.replaceAll("'", "''")}'`);
    const batch = (await gatewayGet(
      `/spreadsheets/${SPREADSHEET_ID}/values:batchGet?${params.toString()}`,
      lovableKey,
      sheetsKey,
    )) as Batch;

    const data: SheetData = {
      pages: names.map((title, index) =>
        parseSheet(title, batch.valueRanges?.[index]?.values ?? []),
      ),
    };
    cache = { at: Date.now(), data };
    return data;
  } catch (error) {
    // A stale copy is better than an error page when Google is briefly unreachable.
    if (cache) return cache.data;
    throw error;
  }
}
