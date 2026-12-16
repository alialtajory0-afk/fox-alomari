export function isApplicationStatusHeader(header: string) {
  return /تقديم|القبول/.test(header);
}

export function applicationStatusTone(value: string) {
  if (
    /غير\s*(?:مفتوح|مفتوحة|متاح|متاحة)/.test(value) ||
    /مغلق|مغلقة|مقفل|مقفلة|متوقف/.test(value)
  ) {
    return "border-destructive/40 text-destructive";
  }
  if (/مفتوح|مفتوحة|متاح|متاحة|يستقبل/.test(value)) {
    return "border-success/40 text-success";
  }
  return "border-border text-muted-foreground";
}

export function applicationStatusDotTone(value: string) {
  const tone = applicationStatusTone(value);
  if (tone.includes("success")) return "bg-success";
  if (tone.includes("destructive")) return "bg-destructive";
  return "bg-muted-foreground";
}
