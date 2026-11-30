import type { Guarantee, GuaranteeUnit } from "@/lib/types";

/**
 * A business's own workmanship guarantees: up to three, each a term (a
 * number of years, months, weeks or days) and a description of the work it
 * covers, for example "4 weeks: drain unblocking, provided...". No server
 * code here, so the forms can use it too.
 */

export const maxGuarantees = 3;
export const guaranteeUnits: { value: GuaranteeUnit; label: string }[] = [
  { value: "years", label: "Years" },
  { value: "months", label: "Months" },
  { value: "weeks", label: "Weeks" },
  { value: "days", label: "Days" },
];
/**
 * Longest term accepted for each unit, so each term uses the tidiest unit:
 * up to 30 days or 51 weeks. Months can go up to 50 years' worth, and a
 * whole number of years in months is saved as years ("12 months" becomes
 * "1 year"), while "18 months" stays as it is.
 */
export const maxTerm: Record<GuaranteeUnit, number> = { years: 50, months: 600, weeks: 51, days: 30 };
const TOO_LONG: Partial<Record<GuaranteeUnit, string>> = {
  weeks: "For 52 weeks or more, please choose Years, for example 1 year.",
  days: "For more than 30 days, please choose Weeks or Months.",
};
export const maxGuaranteeDescription = 300;

/** What a form holds for one guarantee, before checking. */
export interface GuaranteeDraft {
  length: string;
  unit: GuaranteeUnit;
  description: string;
}

export const blankGuarantee = (): GuaranteeDraft => ({ length: "", unit: "years", description: "" });

/** A whole number of years given in months is saved as years: 12 months is 1 year, 18 months stays 18 months. */
export function tidyTerm(length: number, unit: GuaranteeUnit): { length: number; unit: GuaranteeUnit } {
  return unit === "months" && length % 12 === 0 ? { length: length / 12, unit: "years" } : { length, unit };
}

/** "4 weeks", "18 months", "1 year". */
export function formatTerm(g: Pick<Guarantee, "length" | "unit">): string {
  const singular = g.unit.slice(0, -1);
  return `${g.length} ${g.length === 1 ? singular : g.unit}`;
}

const DAYS: Record<GuaranteeUnit, number> = { years: 365.25, months: 30.44, weeks: 7, days: 1 };
const inDays = (g: Guarantee) => g.length * DAYS[g.unit];

/** One short line for a card: "10 years", or "4 weeks to 18 months" when there are several. */
export function guaranteeSummary(gs: Guarantee[]): string {
  if (gs.length === 0) return "No written guarantee";
  const sorted = [...gs].sort((a, b) => inDays(a) - inDays(b));
  const low = formatTerm(sorted[0]);
  const high = formatTerm(sorted[sorted.length - 1]);
  return low === high ? low : `${low} to ${high}`;
}

/**
 * Checks a list of guarantees from a form. `none` means the business gives
 * no written guarantee. Otherwise the first must be complete; any others
 * opened must be complete too. Errors are keyed guarantee0Length,
 * guarantee0Description and so on.
 */
export function parseGuarantees(
  input: unknown,
  none: boolean,
): { ok: true; guarantees: Guarantee[] } | { ok: false; errors: Record<string, string> } {
  if (none) return { ok: true, guarantees: [] };
  const list = (Array.isArray(input) ? input : []).slice(0, maxGuarantees) as Record<string, unknown>[];
  const errors: Record<string, string> = {};
  const guarantees: Guarantee[] = [];
  if (list.length === 0) list.push({});
  list.forEach((raw, i) => {
    const unit = guaranteeUnits.some((u) => u.value === raw?.unit) ? (raw.unit as GuaranteeUnit) : "years";
    const lengthText = String(raw?.length ?? "").trim();
    const length = /^\d{1,5}$/.test(lengthText) ? Number(lengthText) : NaN;
    const description = String(raw?.description ?? "").trim().replace(/\s+/g, " ");
    if (!(length >= 1 && length <= maxTerm[unit]))
      errors[`guarantee${i}Length`] =
        length > maxTerm[unit] && TOO_LONG[unit] ? TOO_LONG[unit] : `Enter a whole number of ${unit} from 1 to ${maxTerm[unit]}.`;
    if (!description) errors[`guarantee${i}Description`] = "Say what work this guarantee covers.";
    else if (description.length > maxGuaranteeDescription) errors[`guarantee${i}Description`] = `Please keep this to ${maxGuaranteeDescription} characters or fewer.`;
    if (!errors[`guarantee${i}Length`] && !errors[`guarantee${i}Description`]) guarantees.push({ ...tidyTerm(length, unit), description });
  });
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, guarantees };
}

/**
 * The guarantees on a record, reading older records that only had a number
 * of years. null means we don't know; an empty list means none given.
 */
export function guaranteesOf(r: { workmanshipGuarantees?: Guarantee[] | null; workmanshipGuaranteeYears?: number | null }): Guarantee[] | null {
  if (r.workmanshipGuarantees !== undefined && r.workmanshipGuarantees !== null) return r.workmanshipGuarantees;
  if (r.workmanshipGuaranteeYears == null) return null;
  return r.workmanshipGuaranteeYears > 0 ? [{ length: r.workmanshipGuaranteeYears, unit: "years", description: "" }] : [];
}

/** Form values for editing, from a record. */
export function draftsOf(gs: Guarantee[] | null): GuaranteeDraft[] {
  return gs && gs.length ? gs.map((g) => ({ length: String(g.length), unit: g.unit, description: g.description })) : [blankGuarantee()];
}

/** In words, for /admin and our own emails: "4 weeks (drain unblocking); 12 months (repairs)". */
export function describeGuarantees(gs: Guarantee[] | null): string {
  if (gs === null) return "not given";
  if (gs.length === 0) return "none";
  return gs.map((g) => `${formatTerm(g)}${g.description ? ` (${g.description})` : ""}`).join("; ");
}
