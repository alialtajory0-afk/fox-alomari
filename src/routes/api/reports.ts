import { createFileRoute } from "@tanstack/react-router";

import { readSession } from "@/lib/discord-auth.server";
import { appendReportRow, loadSheet, readPermissionUserIds } from "@/lib/sheet.server";
import { groupReportSections } from "@/lib/report-groups";

export const Route = createFileRoute("/api/reports")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const session = await readSession(request);
        if (!session)
          return Response.json({ error: "يجب تسجيل الدخول عبر Discord" }, { status: 401 });

        const lovableKey = process.env["LOVABLE_API_KEY"];
        const sheetsKey = process.env["GOOGLE_SHEETS_API_KEY"];
        if (!lovableKey || !sheetsKey) {
          return Response.json({ error: "ربط Google Sheets غير جاهز" }, { status: 500 });
        }

        const ownerId = process.env["DISCORD_OWNER_ID"] || "1468033420201431142";
        const editorIds = await readPermissionUserIds(lovableKey, sheetsKey);
        if (session.sub !== ownerId && !editorIds.includes(session.sub)) {
          return Response.json({ error: "ليس لديك صلاحية إضافة تقرير" }, { status: 403 });
        }

        const body = (await request.json()) as {
          pageName?: string;
          values?: Record<string, string>;
        };
        if (!body.pageName || !body.values) {
          return Response.json({ error: "بيانات التقرير ناقصة" }, { status: 400 });
        }

        const data = await loadSheet(lovableKey, sheetsKey);
        const page = data.pages.find((item) => item.name === body.pageName);
        if (!page) return Response.json({ error: "صفحة التقارير غير موجودة" }, { status: 404 });
        const reportData = groupReportSections(page.tables);
        if (!reportData) {
          return Response.json({ error: "جدول سجل التقارير غير موجود" }, { status: 404 });
        }

        const headers = reportData.table.headers;
        let nextNumber = 1;
        for (const group of reportData.groups) {
          const match = /(\d+)$/.exec(group.id);
          if (match) nextNumber = Math.max(nextNumber, Number(match[1]) + 1);
        }
        const idColumn = headers.findIndex((header) => /رقم التقرير|كود التقرير/.test(header));
        const id = `MOD-REP-${String(nextNumber).padStart(2, "0")}`;
        const values = headers.map((header, index) => {
          if (index === idColumn) return id;
          return String(body.values?.[header] ?? "")
            .trim()
            .slice(0, 500);
        });

        await appendReportRow(lovableKey, sheetsKey, page.name, values);
        return Response.json({ ok: true, id });
      },
    },
  },
});
