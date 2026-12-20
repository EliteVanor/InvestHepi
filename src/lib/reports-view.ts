/** Browser-safe part of reader reports (reports.ts): what a reader can say was wrong with a story card. */
export const REPORT_KINDS = ["fact", "translation", "other"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];
