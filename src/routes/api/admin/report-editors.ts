import { createFileRoute } from "@tanstack/react-router";

import { hashPassword, randomSalt, readReportSession } from "@/lib/report-auth.server";
import { readReportEditorRecords, writeReportEditorRecords } from "@/lib/sheet.server";

export const Route = createFileRoute("/api/admin/report-editors")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const session = await readReportSession(request);
        if (!session?.owner) {
          return Response.json({ error: "صلاحيات المسؤول مطلوبة" }, { status: 403 });
        }
        const records = await readReportEditorRecords(
          process.env["LOVABLE_API_KEY"],
          process.env["GOOGLE_SHEETS_API_KEY"],
        );
        return Response.json({ records });
      },
      POST: async ({ request }) => {
        const session = await readReportSession(request);
        if (!session?.owner) {
          return Response.json({ error: "صلاحيات المسؤول مطلوبة" }, { status: 403 });
        }
        const body = (await request.json()) as {
          action?: "add" | "remove";
          username?: string;
          name?: string;
          password?: string;
        };
        const username = String(body.username ?? "")
          .trim()
          .toLowerCase();
        if (!/^[a-z0-9._-]{3,40}$/.test(username)) {
          return Response.json({ error: "اسم المستخدم غير صالح" }, { status: 400 });
        }
        if (body.action === "add") {
          if (!body.password || body.password.length < 10) {
            return Response.json(
              { error: "كلمة المرور يجب أن لا تقل عن 10 رموز" },
              { status: 400 },
            );
          }
          const salt = randomSalt();
          const hash = await hashPassword(body.password, salt);
          const records = await readReportEditorRecords(
            process.env["LOVABLE_API_KEY"],
            process.env["GOOGLE_SHEETS_API_KEY"],
          );
          const next = [
            ...records.filter((record) => record.username !== username),
            {
              username,
              name: String(body.name ?? "").trim(),
              salt,
              hash,
              permission: "تعديل تقاريره فقط" as const,
            },
          ];
          await writeReportEditorRecords(
            process.env["LOVABLE_API_KEY"],
            process.env["GOOGLE_SHEETS_API_KEY"],
            next,
          );
          return Response.json({
            ok: true,
            record: next.at(-1),
            records: next,
          });
        }
        const records = await readReportEditorRecords(
          process.env["LOVABLE_API_KEY"],
          process.env["GOOGLE_SHEETS_API_KEY"],
        );
        const next = records.filter((record) => record.username !== username);
        await writeReportEditorRecords(
          process.env["LOVABLE_API_KEY"],
          process.env["GOOGLE_SHEETS_API_KEY"],
          next,
        );
        return Response.json({ ok: true, records: next });
      },
    },
  },
});
