// A balance's due date (a local date, "2026-12-17") written for people. Import-free.

export type DueForm = "sheet" | "long" | "full";

const FORMS: Record<DueForm, Intl.DateTimeFormatOptions> = {
  /** "Thu, Dec 17, 2026": the Sheet. */
  sheet: { weekday: "short", month: "short", day: "numeric", year: "numeric" },
  /** "Thursday, December 17": the owner's note, where the year is obvious. */
  long: { weekday: "long", month: "long", day: "numeric" },
  /** "Thursday, December 17, 2026": the visitor's email and thank-you page. */
  full: { weekday: "long", month: "long", day: "numeric", year: "numeric" },
};

/** The date as text, or the date itself when it is not a real calendar date. A date has no time zone, so the weekday never shifts. */
export function dueDateText(date: string, form: DueForm): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const at = new Date(Date.UTC(year, month - 1, day, 12));
  if (at.getUTCFullYear() !== year || at.getUTCMonth() !== month - 1 || at.getUTCDate() !== day) return date;
  return new Intl.DateTimeFormat("en-US", { ...FORMS[form], timeZone: "UTC" }).format(at);
}
