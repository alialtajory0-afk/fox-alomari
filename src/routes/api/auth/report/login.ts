import { createFileRoute } from "@tanstack/react-router";

import { BOOTSTRAP_ADMIN, createReportSessionCookie, hashPassword } from "@/lib/report-auth.server";
import { readReportEditorRecords } from "@/lib/sheet.server";

export const Route = createFileRoute("/api/auth/report/login")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as { username?: string; password?: string };
        const username = String(body.username ?? "")
          .trim()
          .toLowerCase();
        const password = String(body.password ?? "");
        if (!username || !password) {
          return Response.json({ error: "اسم المستخدم وكلمة المرور مطلوبان" }, { status: 400 });
        }
        let editor = null as null | {
          username: string;
          name: string;
          salt: string;
          hash: string;
        };
        if (username === BOOTSTRAP_ADMIN.username) {
          editor = BOOTSTRAP_ADMIN;
        } else {
          const records = await readReportEditorRecords(
            process.env["LOVABLE_API_KEY"],
            process.env["GOOGLE_SHEETS_API_KEY"],
          );
          editor = records.find((record) => record.username === username) ?? null;
        }
        if (!editor) {
          return Response.json({ error: "بيانات الدخول غير صحيحة" }, { status: 401 });
        }
        const hash = await hashPassword(password, editor.salt);
        if (hash !== editor.hash) {
          return Response.json({ error: "بيانات الدخول غير صحيحة" }, { status: 401 });
        }
        const cookie = await createReportSessionCookie({
          username: editor.username,
          name: editor.name,
          owner: editor.username === "admin",
        });
        return new Response(
          JSON.stringify({
            ok: true,
            user: editor.username,
            name: editor.name,
            owner: editor.username === "admin",
          }),
          {
            status: 200,
            headers: {
              "Content-Type": "application/json",
              "Set-Cookie": cookie,
              "Cache-Control": "no-store",
            },
          },
        );
      },
    },
  },
});
