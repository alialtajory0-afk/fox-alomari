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
