import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold' | 'glass'

const variants: Record<Variant, string> = {
  // Member side (on the night sky).
  gold: 'bg-marigold text-night shadow-[0_2px_0_var(--color-marigold-deep),0_10px_24px_-8px_rgb(255_182_39/0.6)] hover:bg-[#ffc24d] disabled:bg-moon-faint disabled:text-night-2 disabled:shadow-none',
  glass:
    'bg-white/8 text-moon shadow-[inset_0_0_0_1px_rgb(255_255_255/0.14)] hover:bg-white/14 disabled:text-moon-faint',
  primary:
    'bg-ribbon text-card shadow-paper hover:bg-ribbon-deep disabled:bg-ink-ghost',
  secondary:
    'bg-card text-ink shadow-paper hover:bg-well disabled:text-ink-ghost',
  ghost: 'text-ink-soft hover:bg-well hover:text-ink disabled:text-ink-ghost',
  danger:
    'bg-card text-wine shadow-paper hover:bg-wine hover:text-card disabled:text-ink-ghost',
}

/** 40px tall (44px hit area via padding on touch), 8px radius, 14/600. */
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
      className={`inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-[background-color,color,transform] duration-150 ease-(--ease-out-soft) active:scale-[0.97] disabled:cursor-not-allowed disabled:active:scale-100 ${variants[variant]} ${className}`}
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
