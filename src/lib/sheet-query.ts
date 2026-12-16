import { queryOptions } from "@tanstack/react-query";
import { getSheetData } from "./sheet.functions";

export const sheetQuery = queryOptions({
  queryKey: ["sheet"],
  queryFn: () => getSheetData(),
  staleTime: 60_000,
  refetchInterval: 60_000,
  refetchIntervalInBackground: false,
});
