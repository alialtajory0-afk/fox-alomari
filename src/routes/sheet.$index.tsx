import { useEffect, useState, type FormEvent } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { Check, ChevronDown, ChevronUp, Plus, X } from "lucide-react";

import { SheetError, SheetNotFound } from "@/components/sheet-states";
import { EmptyPage, PageHeading, SiteShell, StatGrid } from "@/components/site-shell";
import { TableExplorer } from "@/components/table-explorer";
import { canonicalSheetPath } from "@/lib/sheet-page-index";
import { groupReportSections, type ReportGroup } from "@/lib/report-groups";
import type { SheetPage, SheetTable } from "@/lib/sheet-parse";
import { sheetQuery } from "@/lib/sheet-query";

export const Route = createFileRoute("/sheet/$index")({
  loader: async ({ context, params }) => {
    const data = await context.queryClient.ensureQueryData(sheetQuery);
    const canonicalPath = canonicalSheetPath(
      data.pages.map((page) => page.name),
      Number(params.index),
    );
    if (canonicalPath) throw redirect({ to: canonicalPath });
    return data;
  },
  head: ({ loaderData, params }) => ({
    meta: [{ title: `${loaderData?.pages[Number(params.index)]?.name ?? "صفحة"} | وزارة الدفاع` }],
  }),
  component: ExtraPage,
  errorComponent: SheetError,
  notFoundComponent: SheetNotFound,
});

function ReportCard({
  group,
  table,
  expanded,
  onToggle,
}: {
  group: ReportGroup;
  table: SheetTable;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <article className="overflow-hidden rounded-md border border-border bg-card">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-4 p-4 text-start transition-colors hover:bg-accent/40 sm:p-5"
      >
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-2">
            <bdi className="rounded-sm bg-accent px-2 py-1 font-mono text-sm font-bold text-primary">
              {group.id}
            </bdi>
            <span className="text-base font-black">{group.title}</span>
          </span>
          <span className="mt-2 block text-xs text-muted-foreground">
            {expanded ? "اضغط لإخفاء تفاصيل التقرير" : "اضغط لعرض تفاصيل التقرير"}
          </span>
        </span>
        {expanded ? (
          <ChevronUp className="size-5 shrink-0 text-primary" aria-hidden />
        ) : (
          <ChevronDown className="size-5 shrink-0 text-primary" aria-hidden />
        )}
      </button>

      {expanded ? (
        <div className="border-t border-border p-4 sm:p-5">
          <dl className="grid gap-3 sm:grid-cols-2">
            {group.row.map((value, column) => {
              const header = table.headers[column] ?? `تفصيل ${column + 1}`;
              if (!value || value === group.id || value === group.title) return null;
              return (
                <div
                  key={column}
                  className="rounded-sm border border-border/70 bg-background/40 p-3"
                >
                  <dt className="text-xs text-muted-foreground">{header}</dt>
                  <dd className="mt-1 text-sm font-semibold">
                    <bdi>{value}</bdi>
                  </dd>
                </div>
              );
            })}
          </dl>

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

          {group.details.length > 0 ? (
            <div className="mt-6 space-y-8">
              {group.details.map((detail, index) => (
                <section key={`${detail.title}-${index}`}>
                  {detail.title ? (
                    <h2 className="mb-4 text-lg font-black">{detail.title}</h2>
                  ) : null}
                  <ReportSectionTable table={detail} />
                </section>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-md border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              لا توجد أقسام تفصيلية مرتبطة بهذا التقرير حالياً.
            </p>
          )}
        </div>
      ) : null}
    </article>
  );
}

function ReportSectionTable({ table }: { table: SheetTable }) {
  const [query, setQuery] = useState("");

  return (
    <TableExplorer
      table={{ ...table, title: "" }}
      query={query}
      onQuery={setQuery}
      searchLabel="ابحث في تفاصيل التقرير"
      filters={[]}
    />
  );
}

function ReportsView({ page }: { page: SheetPage }) {
  const [expandedReport, setExpandedReport] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [owner, setOwner] = useState(false);
  const [activeUser, setActiveUser] = useState("");
  const [loginOpen, setLoginOpen] = useState(false);
  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [adminOpen, setAdminOpen] = useState(false);
  const [editorUsername, setEditorUsername] = useState("");
  const [editorName, setEditorName] = useState("");
  const [editorPassword, setEditorPassword] = useState("");
  const [editors, setEditors] = useState<Array<{ id: string; name: string; permission: string }>>(
    [],
  );
  const [saving, setSaving] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [detailValues, setDetailValues] = useState<Record<string, Record<string, string>>>({});
  const [result, setResult] = useState("");
  const reportData = groupReportSections(page.tables);

  useEffect(() => {
    void fetch("/api/auth/report/session")
      .then((response) => response.json())
      .then((data: { authorized?: boolean; owner?: boolean; user?: { name?: string } }) => {
        setAuthorized(Boolean(data.authorized));
        setOwner(Boolean(data.owner));
        setActiveUser(data.user?.name || "");
      })
      .catch(() => setAuthorized(false));
  }, []);

  const openAdmin = async () => {
    setAdminOpen(true);
    try {
      const response = await fetch("/api/admin/report-editors");
      const data = (await response.json()) as {
        records?: Array<{ username: string; name: string; permission: string }>;
      };
      setEditors(
        (data.records ?? []).map((record) => ({
          id: record.username,
          name: record.name,
          permission: record.permission,
        })),
      );
    } catch {
      setEditors([]);
    }
  };

  const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setResult("");
    try {
      const response = await fetch("/api/auth/report/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: loginUsername,
          password: loginPassword,
        }),
      });
      const data = (await response.json()) as {
        ok?: boolean;
        error?: string;
        owner?: boolean;
        name?: string;
        user?: string;
      };
      if (!response.ok) {
        setResult(
          data.error === "بيانات الدخول غير صحيحة"
            ? "اسم المستخدم أو كلمة المرور غير صحيحة."
            : "تعذر تسجيل الدخول.",
        );
        return;
      }
      setAuthorized(true);
      setOwner(Boolean(data.owner));
      setActiveUser(data.name || data.user || "");
      setLoginOpen(false);
      setLoginPassword("");
    } catch {
      setResult("تعذر الاتصال بخدمة تسجيل الدخول.");
    }
  };

  const updateEditor = async (
    action: "add" | "remove",
    username: string,
    name = "",
    password = "",
  ) => {
    const response = await fetch("/api/admin/report-editors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, username, name, password }),
    });
    const data = (await response.json()) as {
      records?: Array<{ username: string; name: string; permission: string }>;
      error?: string;
    };

    if (!response.ok) throw new Error(data.error || "تعذر تحديث المحررين");
    setEditors(
      (data.records ?? []).map((record) => ({
        id: record.username,
        name: record.name,
        permission: record.permission,
      })),
    );
  };

  const closeForm = () => {
    setFormOpen(false);
    setFormValues({});
    setDetailValues({});
    setResult("");
  };

  if (!reportData) {
    return (
      <div className="mt-8 space-y-8">
        {page.tables.map((table, index) => (
          <ReportSectionTable key={`${table.title}-${index}`} table={table} />
        ))}
      </div>
    );
  }

  const { table, groups } = reportData;
  const idColumn = table.headers.findIndex((header) => /رقم التقرير|كود التقرير/.test(header));
  const fields = table.headers
    .map((header, index) => ({ header, index }))
    .filter(({ index }) => index !== idColumn);
  const templateGroups = reportData.groups;
  const templateGroup =
    templateGroups.find((group) => /MOD-REP-01/i.test(group.id)) ?? templateGroups[0];
  const detailTemplates = templateGroup?.details ?? [];

  const submitReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setResult("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageName: page.name,
          values: formValues,
          details: detailValues,
        }),
      });
      const data = (await response.json()) as { id?: string; error?: string };
      if (!response.ok) throw new Error(data.error || "تعذر حفظ التقرير");
      setResult(`تم إكمال التقرير ${data.id ?? ""}`);
      setFormValues({});
      setDetailValues({});
    } catch (error) {
      setResult(error instanceof Error ? error.message : "تعذر حفظ التقرير");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="mt-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        {table.title ? <h2 className="text-xl font-black">{table.title}</h2> : null}
        <div className="flex items-center gap-2">
          {owner ? (
            <button
              type="button"
              onClick={() => void openAdmin()}
              className="rounded-sm border border-primary/40 px-3 py-2 text-xs font-bold text-primary"
            >
              إدارة المحررين
            </button>
          ) : null}
          {authorized ? (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-400">
                تم تفعيل الدخول
                {activeUser ? ` · ${activeUser}` : ""}
              </span>
              <button
                type="button"
                onClick={() => setFormOpen(true)}
                className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/20 transition-transform hover:scale-105"
                aria-label="إضافة تقرير جديد"
                title="إضافة تقرير جديد"
              >
                <Plus className="size-5" aria-hidden />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setLoginOpen(true)}
              className="rounded-sm border border-primary/40 px-3 py-2 text-xs font-bold text-primary"
            >
              تسجيل الدخول
            </button>
          )}
        </div>
      </div>

      {loginOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={submitLogin}
            className="w-full max-w-md rounded-lg border border-primary/30 bg-card p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-primary">دخول محرري التقارير</p>
                <h2 className="mt-1 text-xl font-black">اسم المستخدم وكلمة المرور</h2>
              </div>
              <button
                type="button"
                onClick={() => setLoginOpen(false)}
                className="grid size-9 place-items-center rounded-sm border border-border text-muted-foreground"
                aria-label="إغلاق تسجيل الدخول"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="mt-5 grid gap-4">
              <label className="grid gap-2 text-sm font-semibold">
                اسم المستخدم
                <input
                  value={loginUsername}
                  onChange={(event) => setLoginUsername(event.target.value)}
                  autoComplete="username"
                  className="h-11 rounded-md border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
                />
              </label>
              <label className="grid gap-2 text-sm font-semibold">
                كلمة المرور
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(event) => setLoginPassword(event.target.value)}
                  autoComplete="current-password"
                  className="h-11 rounded-md border border-input bg-background px-3 text-sm font-normal outline-none focus:ring-2 focus:ring-ring"
                />
              </label>
            </div>
            {result ? (
              <p
                className="mt-4 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-400"
                role="status"
              >
                {result}
              </p>
            ) : null}
            <button
              type="submit"
              className="mt-5 h-11 w-full rounded-sm bg-primary text-sm font-black text-primary-foreground"
            >
              دخول
            </button>
          </form>
        </div>
      ) : null}

      {adminOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <section className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-lg border border-primary/30 bg-card p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-primary">صلاحيات التقارير</p>
                <h2 className="mt-1 text-xl font-black">إدارة محرري التقارير</h2>
              </div>
              <button
                type="button"
                onClick={() => setAdminOpen(false)}
                className="grid size-9 place-items-center rounded-sm border border-border text-muted-foreground"
                aria-label="إغلاق إدارة المحررين"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <input
                value={editorUsername}
                onChange={(event) => setEditorUsername(event.target.value)}
                placeholder="اسم المستخدم"
                className="h-11 rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <input
                value={editorName}
                onChange={(event) => setEditorName(event.target.value)}
                placeholder="اسم المحرر"
                className="h-11 rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <input
                type="password"
                value={editorPassword}
                onChange={(event) => setEditorPassword(event.target.value)}
                placeholder="كلمة مرور جديدة"
                className="h-11 rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
              />
              <button
                type="button"
                onClick={() =>
                  void updateEditor("add", editorUsername, editorName, editorPassword)
                    .then(() => {
                      setEditorUsername("");
                      setEditorName("");
                      setEditorPassword("");
                    })
                    .catch((error: unknown) =>
                      setResult(error instanceof Error ? error.message : "تعذر الإضافة"),
                    )
                }
                className="h-11 rounded-sm bg-primary px-4 text-sm font-black text-primary-foreground"
              >
                إضافة
              </button>
            </div>
            <ul className="mt-5 space-y-2">
              {editors.map((editor) => (
                <li
                  key={editor.id}
                  className="flex items-center justify-between gap-3 rounded-md border border-border p-3"
                >
                  <div className="min-w-0">
                    <bdi className="block font-mono text-sm">{editor.id}</bdi>
                    <span className="block truncate text-xs text-muted-foreground">
                      {editor.name || "بدون اسم"} · {editor.permission}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void updateEditor("remove", editor.id).catch(() => undefined)}
                    className="shrink-0 rounded-sm border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-400"
                  >
                    إزالة
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      ) : null}

      {formOpen ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={submitReport}
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-lg border border-primary/30 bg-card p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-primary">تقرير مسؤول جديد</p>
                <h2 className="mt-1 text-xl font-black">نموذج إكمال التقرير</h2>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="grid size-9 place-items-center rounded-sm border border-border text-muted-foreground"
                aria-label="إغلاق النموذج"
              >
                <X className="size-4" aria-hidden />
              </button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {fields.map(({ header }) => (
                <label key={header} className="grid gap-2 text-sm font-semibold">
                  <span>{header}</span>
                  <textarea
                    required
                    rows={2}
                    value={formValues[header] ?? ""}
                    onChange={(event) =>
                      setFormValues((current) => ({
                        ...current,
                        [header]: event.target.value,
                      }))
                    }
                    className="min-h-20 resize-y rounded-md border border-input bg-background px-3 py-2 text-sm font-normal text-foreground outline-none focus:ring-2 focus:ring-ring"
                  />
                </label>
              ))}
              {detailTemplates.map((detail, detailIndex) => (
                <div
                  key={`${detail.title}-${detailIndex}`}
                  className="sm:col-span-2 rounded-md border border-border bg-background/30 p-4"
                >
                  {detail.title ? (
                    <h3 className="mb-3 text-sm font-black text-primary">{detail.title}</h3>
                  ) : null}
                  <div className="grid gap-4 sm:grid-cols-2">
                    {detail.headers.map((header, headerIndex) => (
                      <label
                        key={`${header}-${headerIndex}`}
                        className="grid gap-2 text-sm font-semibold"
                      >
                        <span>{header}</span>
                        <textarea
                          required
                          rows={2}
                          value={detailValues[detail.title]?.[header] ?? ""}
                          onChange={(event) =>
                            setDetailValues((current) => ({
                              ...current,
                              [detail.title]: {
                                ...(current[detail.title] ?? {}),
                                [header]: event.target.value,
                              },
                            }))
                          }
                          className="min-h-20 resize-y rounded-md border border-input bg-background px-3 py-2 text-sm font-normal text-foreground outline-none focus:ring-2 focus:ring-ring"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            {result ? (
              <p
                className={`mt-4 rounded-md border p-3 text-sm ${
                  result.startsWith("تم")
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                    : "border-red-500/40 bg-red-500/10 text-red-400"
                }`}
                role="status"
              >
                {result}
              </p>
            ) : null}
            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-sm bg-primary px-5 py-3 text-sm font-black text-primary-foreground disabled:opacity-60"
              >
                <Check className="size-4" aria-hidden />
                {saving ? "جارٍ الحفظ..." : "اكتمل التقرير"}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      {groups.length > 0 ? (
        <div className="space-y-3">
          {groups.map((group) => (
            <ReportCard
              key={group.key}
              group={group}
              table={table}
              expanded={expandedReport === group.key}
              onToggle={() =>
                setExpandedReport((current) => (current === group.key ? null : group.key))
              }
            />
          ))}
        </div>
      ) : (
        <EmptyPage />
      )}
    </section>
  );
}

function ExtraPage() {
  const { data } = useSuspenseQuery(sheetQuery);
  const { index } = Route.useParams();
  const position = Number(index);
  const page = position >= 2 ? data.pages[position] : undefined;
  if (!page) return <SheetNotFound />;
  const tabs = data.pages.map((item) => item.name);
  const isReportsPage = /تقارير/.test(page.name);

  return (
    <SiteShell tabs={tabs}>
      <PageHeading page={page} />
      <StatGrid page={page} />
      {page.tables.length > 0 ? (
        isReportsPage ? (
          <ReportsView page={page} />
        ) : (
          page.tables.map((table, index) => (
            <div key={index} className="mt-8">
              <ReportSectionTable table={table} />
            </div>
          ))
        )
      ) : (
        <div className="mt-8">
          <EmptyPage />
        </div>
      )}
    </SiteShell>
  );
}
