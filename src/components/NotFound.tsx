import { Link } from '@tanstack/react-router'

export function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-night px-6 text-center text-moon">
      <div>
        <h1 className="font-play text-[40px] leading-none font-extrabold tracking-tight">
          Nothing in this box
        </h1>
        <p className="mt-3 text-moon-soft">That page doesn’t exist.</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-xl bg-marigold px-6 py-3 font-semibold text-night"
        >
          Back to the draw
        </Link>
      </div>
    </main>
  )
}
