"use client";

import { useId } from "react";
import { buttonClass } from "@/components/ui/Button";
import { blankGuarantee, guaranteeUnits, maxGuaranteeDescription, maxGuarantees, maxTerm, type GuaranteeDraft } from "@/lib/guarantees";
import type { GuaranteeUnit } from "@/lib/types";

const inputClass =
  "min-h-11 w-full rounded-lg border-[1.5px] border-line-strong bg-surface px-3.5 text-[16px] text-ink focus:border-blue focus:outline-none";

/**
 * Up to three workmanship guarantees, each a term (number and unit) and a
 * description. One is shown to begin with; "Add another guarantee type"
 * opens the next. Used on the application form and on /admin.
 */
export function GuaranteeFields({
  value,
  none,
  onChange,
  onNoneChange,
  errors,
  who = "you",
}: {
  value: GuaranteeDraft[];
  none: boolean;
  onChange: (next: GuaranteeDraft[]) => void;
  onNoneChange: (none: boolean) => void;
  errors: Record<string, string>;
  /** "you" on the application form, "they" on /admin. */
  who?: "you" | "they";
}) {
  const id = useId();
  const update = (i: number, patch: Partial<GuaranteeDraft>) => onChange(value.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  const you = who === "you";

  return (
    <div className="grid gap-3" role="group" aria-labelledby={`${id}-label`}>
      <p id={`${id}-label`} className="text-[15px] font-semibold">
        {you ? "Your guarantee on your work" : "Their own workmanship guarantee"}
      </p>
      <p className="-mt-2 text-sm text-muted">
        {you
          ? "Your own written guarantee, separate from any insurance-backed guarantee. If it's different for different kinds of work, add each one."
          : "From their written guarantee: ask to see it before you save. Homeowners see each term and what it covers."}
      </p>

      {!none &&
        value.map((g, i) => (
          <fieldset key={i} className="grid gap-3 rounded-lg border border-line p-4">
            <legend className="px-1 text-sm font-semibold">
              {value.length > 1 ? `Guarantee ${i + 1}` : "Guarantee"}
            </legend>
            <div className="grid gap-1.5">
              <label htmlFor={`${id}-len-${i}`} className="text-[15px] font-semibold">
                Term
              </label>
              <div className="grid grid-cols-[minmax(0,7rem)_minmax(0,10rem)] gap-2">
                <input
                  id={`${id}-len-${i}`}
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={maxTerm[g.unit]}
                  value={g.length}
                  onChange={(e) => update(i, { length: e.target.value })}
                  aria-invalid={errors[`guarantee${i}Length`] ? true : undefined}
                  aria-describedby={errors[`guarantee${i}Length`] ? `${id}-len-${i}-error` : undefined}
                  className={inputClass}
                />
                <select
                  aria-label={`Term ${i + 1}: years, months, weeks or days`}
                  value={g.unit}
                  onChange={(e) => update(i, { unit: e.target.value as GuaranteeUnit })}
                  className={inputClass}
                >
                  {guaranteeUnits.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
              {g.unit === "months" && Number(g.length) >= 12 && Number(g.length) % 12 === 0 && (
                <p className="text-sm text-muted">
                  We&apos;ll show this as {Number(g.length) / 12} year{Number(g.length) === 12 ? "" : "s"}.
                </p>
              )}
              {errors[`guarantee${i}Length`] && (
                <p id={`${id}-len-${i}-error`} className="text-sm font-semibold">
                  {errors[`guarantee${i}Length`]}
                </p>
              )}
            </div>
            <div className="grid gap-1.5">
              <label htmlFor={`${id}-desc-${i}`} className="text-[15px] font-semibold">
                What it covers
              </label>
              <p className="-mt-1 text-sm text-muted">
                For example: &ldquo;All our work&rdquo;, or &ldquo;Drain unblocking, provided any later blockage isn&apos;t caused by
                non-flushable items&rdquo;.
              </p>
              <textarea
                id={`${id}-desc-${i}`}
                rows={2}
                maxLength={maxGuaranteeDescription}
                value={g.description}
                onChange={(e) => update(i, { description: e.target.value })}
                aria-invalid={errors[`guarantee${i}Description`] ? true : undefined}
                className={`${inputClass} py-3`}
              />
              {errors[`guarantee${i}Description`] && <p className="text-sm font-semibold">{errors[`guarantee${i}Description`]}</p>}
            </div>
            {i > 0 && (
              <button
                type="button"
                className={`${buttonClass("secondary", "sm")} justify-self-start`}
                onClick={() => onChange(value.filter((_, j) => j !== i))}
              >
                Remove this guarantee
              </button>
            )}
          </fieldset>
        ))}

      {!none && value.length < maxGuarantees && (
        <button type="button" className={`${buttonClass("secondary", "sm")} justify-self-start`} onClick={() => onChange([...value, blankGuarantee()])}>
          + Add another guarantee type
        </button>
      )}

      <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
        <input type="checkbox" checked={none} onChange={(e) => onNoneChange(e.target.checked)} className="size-5 accent-[var(--color-blue)]" />
        {you ? "I don't give a written guarantee" : "They don't give a written guarantee"}
      </label>
    </div>
  );
}
