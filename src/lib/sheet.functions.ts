import { createServerFn } from "@tanstack/react-start";
import { loadSheet } from "./sheet.server";

// Read-only on purpose: the site has no way to write to the spreadsheet.
export const getSheetData = createServerFn({ method: "GET" }).handler(async () =>
  loadSheet(process.env["LOVABLE_API_KEY"], process.env["GOOGLE_SHEETS_API_KEY"]),
);
