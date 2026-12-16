export function findRosterPageIndex(names: string[]) {
  return names.findIndex((name) => {
    const normalized = name.replace(/\s+/g, " ").trim();
    return normalized.includes("سجل القوات") && /كود|عسكري/.test(normalized);
  });
}

export function findUnitsPageIndex(names: string[]) {
  return names.findIndex((name) => {
    const normalized = name.replace(/\s+/g, " ").trim();
    return normalized.includes("رموز") && normalized.includes("الوحدات");
  });
}
