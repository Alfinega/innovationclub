const ZONE = "Africa/Kampala";
const day = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, day: "numeric", month: "short", year: "numeric" });
const clock = new Intl.DateTimeFormat("en-GB", {
  timeZone: ZONE, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true,
});

export const showDay = (d: Date) => day.format(d);
export const showTime = (d: Date) => clock.format(d);
export const ugx = (n: number) => `UGX ${n.toLocaleString("en-UG")}`;
export const words = (value: string) => {
  const text = value.replaceAll("_", " ").toLowerCase();
  return text[0].toUpperCase() + text.slice(1);
};

/** Reads a form's date or date and time as Kampala time, which is always UTC+3. */
export function kampala(value: string) {
  const full = value.length === 10 ? `${value}T00:00` : value;
  const date = new Date(`${full}:00+03:00`);
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(full) && !Number.isNaN(date.getTime()) ? date : null;
}

/** The other way round, for filling a form field. */
export const kampalaField = (d: Date) => new Date(d.getTime() + 3 * 3600_000).toISOString().slice(0, 16);

export const TRACKS = {
  COMPUTING: "Computing", WEB: "HTML and CSS", JAVASCRIPT: "JavaScript", PYTHON: "Python", DATA: "Data", AI: "AI", STEM: "STEM",
} as const;
export const ROLES = { ADMIN: "Admin", OPERATOR: "School operator", PATRON: "Patron", STUDENT: "Student" } as const;
export const CLASSES = ["Senior 1", "Senior 2", "Senior 3", "Senior 4", "Senior 5", "Senior 6"];
