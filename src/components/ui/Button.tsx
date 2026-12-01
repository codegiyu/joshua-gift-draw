import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const variants: Record<Variant, string> = {
  primary:
    'bg-marigold text-night shadow-[0_2px_0_var(--color-marigold-deep),0_10px_24px_-10px_rgb(255_182_39/0.6)] hover:bg-[#ffc24d] disabled:bg-night-3 disabled:text-moon-faint disabled:shadow-none',
  secondary:
    'bg-white/8 text-moon shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] hover:bg-white/14 disabled:text-moon-faint',
  ghost:
    'text-moon-soft hover:bg-white/8 hover:text-moon disabled:text-moon-faint',
  danger:
    'bg-hibiscus/12 text-hibiscus-soft shadow-[inset_0_0_0_1px_rgb(255_79_121/0.4)] hover:bg-hibiscus hover:text-night disabled:opacity-50',
}

/** 44px tall, a comfortable touch target. */
export function Button({
  variant = 'secondary',
  busy = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  busy?: boolean
}) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={`inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-[background-color,color,transform] duration-150 ease-(--ease-out-soft) active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 ${variants[variant]} ${className}`}
      {...props}
    >
      {busy ? (
        <span
          aria-hidden
          className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent"
        />
      ) : null}
      {children}
    </button>
  )
}
