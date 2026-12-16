import { Link, type ErrorComponentProps } from "@tanstack/react-router";

const buttonClass =
  "inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/90";

export function SheetError(_: ErrorComponentProps) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-black">تعذّر تحميل السجل</h1>
        <p className="mt-2 text-sm text-muted-foreground">لم نتمكن من قراءة البيانات الآن.</p>
      </div>
    </div>
  );
}

export function SheetNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-black">الصفحة غير موجودة</h1>
        <Link to="/" className={`${buttonClass} mt-6`}>
          العودة للسجل
        </Link>
      </div>
    </div>
  );
}
