export function isApplicationStatusHeader(header: string) {
  return /تقديم|القبول/.test(header);
}

export function applicationStatusTone(value: string) {
  if (
    /غير\s*(?:مفتوح|مفتوحة|متاح|متاحة)/.test(value) ||
    /مغلق|مغلقة|مقفل|مقفلة|مقفول|متوقف/.test(value)
  ) {
    return "border-red-500/40 text-red-400";
  }
  if (/مفتوح|مفتوحة|متاح|متاحة|يستقبل/.test(value)) {
    return "border-emerald-500/40 text-emerald-400";
  }
  return "border-border text-muted-foreground";
}

export function applicationStatusDotTone(value: string) {
  const tone = applicationStatusTone(value);
  if (tone.includes("emerald")) return "bg-emerald-400";
  if (tone.includes("red-")) return "bg-red-400";
  return "bg-muted-foreground";
}
