import { useId, useState } from 'react'
import type {
  InputHTMLAttributes,
  ReactNode,
  TextareaHTMLAttributes,
} from 'react'
import { Icon } from './Icon'

/** Inputs are inset: darker than the panel they sit on. 16px stops iOS zooming. */
const control =
  'w-full rounded-xl bg-night px-3.5 text-[16px] text-moon placeholder:text-moon-faint/70 shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] transition-shadow duration-150 focus:shadow-[inset_0_0_0_2px_var(--color-marigold)] focus:outline-none aria-invalid:shadow-[inset_0_0_0_2px_var(--color-hibiscus)]'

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
    <div className="mb-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-moon">
        {children}
      </label>
      {hint ? (
        <p className="mt-0.5 text-[13px] text-moon-faint">{hint}</p>
      ) : null}
    </div>
  )
}

type TextFieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  hint?: ReactNode
  error?: string | null
  /** A control that sits inside the right edge of the input. */
  trailing?: (inputId: string) => ReactNode
}

export function TextField({
  label,
  hint,
  error,
  trailing,
  className = '',
  ...props
}: TextFieldProps) {
  const id = useId()
  return (
    <div className={className}>
      <Label htmlFor={id} hint={hint}>
        {label}
      </Label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`${control} h-12 ${trailing ? 'pr-13' : ''}`}
          {...props}
        />
        {trailing ? (
          <div className="absolute inset-y-0 right-0.5 flex items-center">
            {trailing(id)}
          </div>
        ) : null}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-hibiscus-soft">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/** Password input with a show/hide button. */
export function PasswordField({
  visible,
  onVisibleChange,
  ...props
}: Omit<TextFieldProps, 'type' | 'trailing'> & {
  visible?: boolean
  onVisibleChange?: (visible: boolean) => void
}) {
  const [own, setOwn] = useState(false)
  const shown = visible ?? own
  return (
    <TextField
      {...props}
      type={shown ? 'text' : 'password'}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      trailing={(inputId) => (
        <button
          type="button"
          onClick={() => {
            setOwn(!shown)
            onVisibleChange?.(!shown)
          }}
          // Keeps focus (and the phone keyboard) in the input.
          onMouseDown={(event) => event.preventDefault()}
          aria-controls={inputId}
          aria-label={shown ? 'Hide password' : 'Show password'}
          className="grid size-11 place-items-center rounded-lg text-moon-faint transition-colors hover:text-moon"
        >
          <Icon name={shown ? 'eye-off' : 'eye'} />
        </button>
      )}
    />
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
        className={`${control} min-h-24 py-3 leading-relaxed`}
        {...props}
      />
    </div>
  )
}

/** Inline status line for a form. */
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
      className={`text-sm font-medium ${tone === 'error' ? 'text-hibiscus-soft' : 'text-leaf'}`}
    >
      {children}
    </p>
  )
}
