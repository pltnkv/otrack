const dayMs = 24 * 60 * 60 * 1000;

export function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export function isIsoMonth(value: string): boolean {
  return /^\d{4}-\d{2}$/.test(value);
}

function formatInTz(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value;
  const month = parts.find((p) => p.type === "month")?.value;
  const day = parts.find((p) => p.type === "day")?.value;

  if (!year || !month || !day) {
    throw new Error("Could not format date");
  }

  return `${year}-${month}-${day}`;
}

export function todayInTimezone(timeZone: string): string {
  return formatInTz(new Date(), timeZone);
}

export function dateWithOffsetInTimezone(timeZone: string, daysBack: number): string {
  const now = Date.now();
  const shifted = new Date(now - daysBack * dayMs);
  return formatInTz(shifted, timeZone);
}

export function monthFromDate(date: string): string {
  return date.slice(0, 7);
}
