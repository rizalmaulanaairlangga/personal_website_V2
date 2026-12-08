const MONTHS = {
  january: 1,
  jan: 1,
  februari: 2,
  february: 2,
  feb: 2,
  maret: 3,
  march: 3,
  mar: 3,
  april: 4,
  apr: 4,
  mei: 5,
  may: 5,
  juni: 6,
  june: 6,
  jun: 6,
  juli: 7,
  july: 7,
  jul: 7,
  agustus: 8,
  august: 8,
  aug: 8,
  september: 9,
  sept: 9,
  sep: 9,
  oktober: 10,
  october: 10,
  oct: 10,
  november: 11,
  nov: 11,
  desember: 12,
  december: 12,
  dec: 12,
};

const pad = (value) => String(value).padStart(2, "0");

const toIso = (year, month, day) => {
  if (!month || month < 1 || month > 12 || day < 1 || day > 31) return "";
  const iso = `${year}-${pad(month)}-${pad(day)}`;
  const date = new Date(`${iso}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === iso ? iso : "";
};

export const isValidIsoDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && toIso(...value.split("-").map(Number)) === value;

export function formatDisplayDate(iso) {
  if (!isValidIsoDate(iso)) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00.000Z`));
}

/**
 * Parse one date written as ISO, a long month name in English or Indonesian,
 * or a day/month/year number. Month-only values resolve to the first day.
 */
export function parseDatePart(text) {
  const value = text.trim().toLowerCase().replace(/\s+/g, " ").replace(/,/g, "");
  let match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) return toIso(Number(match[1]), Number(match[2]), Number(match[3]));

  match = value.match(/^(\d{4})-(\d{2})$/);
  if (match) return toIso(Number(match[1]), Number(match[2]), 1);

  match = value.match(/^(\d{1,2}) ([a-z]+) (\d{4})$/);
  if (match) return toIso(Number(match[3]), MONTHS[match[2]], Number(match[1]));

  match = value.match(/^([a-z]+) (\d{1,2}) (\d{4})$/);
  if (match) return toIso(Number(match[3]), MONTHS[match[1]], Number(match[2]));

  match = value.match(/^([a-z]+) (\d{4})$/);
  if (match) return toIso(Number(match[2]), MONTHS[match[1]], 1);

  match = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) return toIso(Number(match[3]), Number(match[2]), Number(match[1]));

  return "";
}

/**
 * Parse a stored timeline such as "21 April 2025 - 9 June 2026" into its
 * start and end dates. Returns null for text that is not a date or a pair
 * of dates, so free text like "2 weeks" is never misread as a period.
 */
export function parsePeriod(text) {
  if (!text || !text.trim()) return null;
  const parts = text.split(/\s+[-–]\s+|\s+to\s+/i).map((part) => part.trim()).filter(Boolean);
  if (parts.length === 1) {
    const start = parseDatePart(parts[0]);
    return start ? { start, end: "" } : null;
  }
  if (parts.length !== 2) return null;
  const start = parseDatePart(parts[0]);
  const end = parseDatePart(parts[1]);
  return start && end ? { start, end } : null;
}

export function formatPeriod(start, end) {
  return [start, end].filter(Boolean).map(formatDisplayDate).filter(Boolean).join(" - ");
}
