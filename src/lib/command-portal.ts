export function findCommandPortalIndex(names: string[]) {
  return names.findIndex((name) => {
    const normalized = name.replace(/\s+/g, " ").trim();
    return normalized.includes("بوابة القيادة") && normalized.includes("الديوان");
  });
}
