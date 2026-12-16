import { createFileRoute } from "@tanstack/react-router";

import { readSession } from "@/lib/discord-auth.server";
import { readPermissionRecords, writePermissionRecords } from "@/lib/sheet.server";

function ownerId() {
  return process.env["DISCORD_OWNER_ID"] || "1468033420201431142";
}

export const Route = createFileRoute("/api/admin/report-editors")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await readSession(request);
        if (!session || session.sub !== ownerId()) {
          return Response.json({ error: "صلاحيات المسؤول مطلوبة" }, { status: 403 });
        }
        const records = await readPermissionRecords(
          process.env["LOVABLE_API_KEY"],
          process.env["GOOGLE_SHEETS_API_KEY"],
        );
        return Response.json({ records });
      },
      POST: async ({ request }) => {
        const session = await readSession(request);
        if (!session || session.sub !== ownerId()) {
          return Response.json({ error: "صلاحيات المسؤول مطلوبة" }, { status: 403 });
        }
        const body = (await request.json()) as {
          action?: "add" | "remove";
          id?: string;
          name?: string;
        };
        const id = String(body.id ?? "").trim();
        if (!/^\d{15,20}$/.test(id)) {
          return Response.json({ error: "معرّف Discord غير صالح" }, { status: 400 });
        }
        const keys = process.env["LOVABLE_API_KEY"];
        const sheetsKey = process.env["GOOGLE_SHEETS_API_KEY"];
        const records = await readPermissionRecords(keys, sheetsKey);
        const next =
          body.action === "remove"
            ? records.filter((record) => record.id !== id)
            : [
                ...records.filter((record) => record.id !== id),
                {
                  id,
                  name: String(body.name ?? "").trim(),
                  permission: "تعديل تقاريره فقط",
                },
              ];
        await writePermissionRecords(keys, sheetsKey, next);
        return Response.json({ ok: true, records: next });
      },
    },
  },
});
