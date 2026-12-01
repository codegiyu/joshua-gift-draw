/**
 * Fairy lights draped across the top of the sky. Pure SVG + CSS twinkle
 * (opacity only), so it costs nothing and stops for reduced motion.
 */
const BULBS = 11
const COLORS = ['#ffb627', '#ff4f79', '#2ec4a6', '#fff6e3', '#8f7cff']

export function StringLights() {
  const width = 800
  // Two shallow swags across the width.
  const y = (x: number) =>
    26 + 22 * Math.abs(Math.sin((x / width) * Math.PI * 2))
  const wire = Array.from({ length: 61 }, (_, i) => {
    const x = (i / 60) * width
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y(x).toFixed(1)}`
  }).join(' ')

  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${width} 90`}
      preserveAspectRatio="xMidYMin slice"
      className="pointer-events-none absolute inset-x-0 top-0 h-16 w-full sm:h-20"
    >
      <path
        d={wire}
        fill="none"
        stroke="rgb(255 255 255 / 0.18)"
        strokeWidth="1.5"
      />
      {Array.from({ length: BULBS }, (_, i) => {
        const x = ((i + 0.5) / BULBS) * width
        const color = COLORS[i % COLORS.length]
        return (
          <g key={i} transform={`translate(${x} ${y(x) + 6})`}>
            <circle r="14" fill={color} opacity="0.18" />
            <ellipse
              rx="5"
              ry="7"
              fill={color}
              style={{
                animation: `twinkle ${2.2 + (i % 4) * 0.5}s ease-in-out ${(i * 0.37) % 2}s infinite`,
              }}
            />
          </g>
        )
      })}
    </svg>
  )
}
