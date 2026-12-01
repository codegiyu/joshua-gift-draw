import { useId } from 'react'
import { GENDERS, GENDER_LABELS } from '#/lib/gender'
import type { Gender } from '#/lib/gender'

/** Two options, both visible: native radios styled as a segmented control. */
export function GenderField({
  value,
  onChange,
}: {
  value: Gender
  onChange: (gender: Gender) => void
}) {
  const name = useId()
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">Gender</legend>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-night p-1 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)]">
        {GENDERS.map((gender) => (
          <label key={gender} className="cursor-pointer">
            <input
              type="radio"
              name={name}
              value={gender}
              checked={value === gender}
              onChange={() => onChange(gender)}
              className="peer sr-only"
            />
            <span className="flex h-10 items-center justify-center rounded-lg text-sm font-semibold text-moon-soft transition-colors peer-checked:bg-night-3 peer-checked:text-moon peer-checked:shadow-[inset_0_0_0_2px_var(--color-marigold)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-marigold">
              {GENDER_LABELS[gender]}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
