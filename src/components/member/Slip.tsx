import { motion } from 'motion/react'

/**
 * A paper slip. Open, it shows a name; folded, it halves in height, the name
 * disappears and a crease shows. Purely visual: the server decides the draw.
 */
export function Slip({
  name,
  folded,
  className = '',
}: {
  name?: string
  folded: boolean
  className?: string
}) {
  return (
    <motion.div
      animate={{ scaleY: folded ? 0.56 : 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      className={`relative grid h-24 w-20 origin-center place-items-center rounded-[6px] bg-paper shadow-slip ${className}`}
    >
      {/* Ruled-paper texture, very faint. */}
      <span
        aria-hidden
        className="absolute inset-0 rounded-[6px] bg-[repeating-linear-gradient(0deg,transparent_0_11px,rgb(52_40_122/0.06)_11px_12px)]"
      />
      <motion.span
        animate={{ opacity: folded ? 0 : 1 }}
        transition={{ duration: 0.15 }}
        className="relative px-1 text-center font-play text-[15px] leading-tight font-bold text-night"
      >
        {name}
      </motion.span>
      <motion.span
        aria-hidden
        animate={{ opacity: folded ? 1 : 0 }}
        className="absolute inset-x-0 top-1/2 h-1/2 rounded-b-[6px] bg-gradient-to-b from-paper-shade to-paper"
      />
      <motion.span
        aria-hidden
        animate={{ opacity: folded ? 1 : 0 }}
        className="absolute inset-x-1 top-1/2 h-px bg-night/15"
      />
    </motion.div>
  )
}
