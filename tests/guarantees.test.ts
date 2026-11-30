import { test } from "node:test";
import assert from "node:assert/strict";
import { formatTerm, guaranteeSummary, guaranteesOf, parseGuarantees } from "@/lib/guarantees";

test("terms read naturally", () => {
  assert.equal(formatTerm({ length: 1, unit: "years" }), "1 year");
  assert.equal(formatTerm({ length: 4, unit: "weeks" }), "4 weeks");
  assert.equal(formatTerm({ length: 12, unit: "months" }), "12 months");
  assert.equal(formatTerm({ length: 1, unit: "days" }), "1 day");
});

test("the card summary is one term, or the shortest to the longest", () => {
  assert.equal(guaranteeSummary([{ length: 10, unit: "years", description: "" }]), "10 years");
  assert.equal(
    guaranteeSummary([
      { length: 1, unit: "years", description: "Repairs" },
      { length: 4, unit: "weeks", description: "Unblocking" },
    ]),
    "4 weeks to 1 year",
  );
  assert.equal(
    guaranteeSummary([
      { length: 18, unit: "months", description: "Repairs" },
      { length: 4, unit: "weeks", description: "Unblocking" },
    ]),
    "4 weeks to 18 months",
  );
});

test("up to three are accepted, and every one opened must be complete", () => {
  const ok = parseGuarantees(
    [
      { length: "4", unit: "weeks", description: " Drain   unblocking " },
      { length: "6", unit: "months", description: "Repairs" },
      { length: "5", unit: "years", description: "New drains" },
      { length: "1", unit: "years", description: "A fourth is ignored" },
    ],
    false,
  );
  assert.ok(ok.ok);
  assert.equal(ok.ok && ok.guarantees.length, 3);
  assert.equal(ok.ok && ok.guarantees[0].description, "Drain unblocking");

  const second = parseGuarantees([{ length: "1", unit: "years", description: "All work" }, { length: "", unit: "months", description: "" }], false);
  assert.ok(!second.ok && second.errors.guarantee1Length && second.errors.guarantee1Description);

  const tooLong = parseGuarantees([{ length: "51", unit: "years", description: "x" }], false);
  assert.ok(!tooLong.ok);
  // Months: any length, with whole years saved as years.
  const months = (n: string) => {
    const r = parseGuarantees([{ length: n, unit: "months", description: "x" }], false);
    return r.ok ? `${r.guarantees[0].length} ${r.guarantees[0].unit}` : "error";
  };
  assert.equal(months("6"), "6 months");
  assert.equal(months("12"), "1 years");
  assert.equal(months("18"), "18 months");
  assert.equal(months("24"), "2 years");
  assert.ok(parseGuarantees([{ length: "51", unit: "weeks", description: "x" }], false).ok);
  const weeks = parseGuarantees([{ length: "52", unit: "weeks", description: "x" }], false);
  assert.ok(!weeks.ok && /choose Years/.test(weeks.errors.guarantee0Length));
  assert.ok(parseGuarantees([{ length: "30", unit: "days", description: "x" }], false).ok);
  const days = parseGuarantees([{ length: "31", unit: "days", description: "x" }], false);
  assert.ok(!days.ok && /Weeks or Months/.test(days.errors.guarantee0Length));
  assert.deepEqual(parseGuarantees([], true), { ok: true, guarantees: [] });
});

test("older records with a number of years still read", () => {
  assert.deepEqual(guaranteesOf({ workmanshipGuaranteeYears: 5 }), [{ length: 5, unit: "years", description: "" }]);
  assert.deepEqual(guaranteesOf({ workmanshipGuaranteeYears: 0 }), []);
  assert.equal(guaranteesOf({}), null);
  assert.deepEqual(guaranteesOf({ workmanshipGuarantees: [], workmanshipGuaranteeYears: 5 }), []);
});
