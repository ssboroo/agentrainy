import type { PeriodId } from "./pricing";

export const issuer = "https://rainydive-license-api.ssboroostore.workers.dev/v1/admin/licenses";

// The Worker accepts days, not months. Clamp to the last day of the target month.
export function licenseDays(period: PeriodId, start = new Date()) {
  const months = { "1m": 1, "6m": 6, "1y": 12 }[period];
  const end = new Date(start);
  end.setUTCMonth(start.getUTCMonth() + months + 1, 0);
  end.setUTCDate(Math.min(start.getUTCDate(), end.getUTCDate()));
  return (end.getTime() - start.getTime()) / 86400000;
}
