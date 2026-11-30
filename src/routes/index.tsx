import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({ component: Home })

// Placeholder until the member flow lands (phase 5).
function Home() {
  return (
    <main className="grid min-h-screen place-items-center p-8 text-center">
      <div>
        <h1 className="text-4xl font-bold">The Joshua Family Gift Draw</h1>
        <p className="mt-4 text-lg">Coming soon 🎁</p>
      </div>
    </main>
  )
}
