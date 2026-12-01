import { Link } from '@tanstack/react-router'
import { MemberShell } from '#/components/member/MemberShell'

export function NotFound() {
  return (
    <MemberShell>
      <main className="mx-auto max-w-md pt-10 text-center">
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
      </main>
    </MemberShell>
  )
}
