/** Confetti in the member palette. Loaded on demand; skipped for reduced motion. */
const COLORS = ['#ffb627', '#ff4f79', '#2ec4a6', '#fff6e3', '#8f7cff']

export async function celebrate(): Promise<void> {
  if (typeof window === 'undefined') return
  const { default: confetti } = await import('canvas-confetti')
  const base = {
    colors: COLORS,
    disableForReducedMotion: true,
    ticks: 220,
    scalar: 1.05,
  }
  void confetti({
    ...base,
    particleCount: 90,
    spread: 75,
    origin: { y: 0.55 },
    startVelocity: 42,
  })
  window.setTimeout(() => {
    void confetti({
      ...base,
      particleCount: 50,
      angle: 60,
      spread: 60,
      origin: { x: 0, y: 0.7 },
    })
    void confetti({
      ...base,
      particleCount: 50,
      angle: 120,
      spread: 60,
      origin: { x: 1, y: 0.7 },
    })
  }, 220)
}
