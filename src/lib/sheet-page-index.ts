import { findCommandPortalIndex } from "@/lib/command-portal";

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

export function canonicalSheetPath(names: string[], index: number) {
  if (findCommandPortalIndex(names) === index) return "/";
  if (findRosterPageIndex(names) === index) return "/roster";
  if (findUnitsPageIndex(names) === index) return "/units";
  return undefined;
}
