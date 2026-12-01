import { useId } from 'react'
import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from 'react'

const control =
  'w-full rounded-lg bg-well px-3 text-[15px] text-ink placeholder:text-ink-ghost shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow duration-150 focus:shadow-[inset_0_0_0_2px_var(--color-ribbon)] focus:outline-none aria-invalid:shadow-[inset_0_0_0_2px_var(--color-wine)]'

function Label({
  htmlFor,
  children,
  hint,
}: {
  htmlFor: string
  children: ReactNode
  hint?: ReactNode
}) {
  return (
    <div className="mb-1.5 flex items-baseline justify-between gap-3">
      <label
        htmlFor={htmlFor}
        className="text-[13px] font-medium text-ink-soft"
      >
        {children}
      </label>
      {hint ? <span className="text-xs text-ink-faint">{hint}</span> : null}
    </div>
  )
}

export function TextField({
  label,
  hint,
  error,
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: ReactNode
  error?: string | null
}) {
  const id = useId()
  return (
    <div className={className}>
      <Label htmlFor={id} hint={hint}>
        {label}
      </Label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`${control} h-11`}
        {...props}
      />
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-wine">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export function TextAreaField({
  label,
  hint,
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string
  hint?: ReactNode
}) {
  const id = useId()
  return (
    <div className={className}>
      <Label htmlFor={id} hint={hint}>
        {label}
      </Label>
      <textarea
        id={id}
        className={`${control} min-h-20 py-2.5 leading-relaxed`}
        {...props}
      />
    </div>
  )
}

/** Inline status line for a form: error in wine, success in pine. */
export function FormMessage({
  tone,
  children,
}: {
  tone: 'error' | 'success'
  children: ReactNode
}) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`text-[13px] ${tone === 'error' ? 'text-wine' : 'text-pine'}`}
    >
      {children}
    </p>
  )
}
