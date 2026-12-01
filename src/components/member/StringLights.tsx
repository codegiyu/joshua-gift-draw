/**
 * Fairy lights draped across the top of the sky. Pure SVG + CSS twinkle
 * (opacity only), so it costs nothing and stops for reduced motion.
 *
 * Drawn at a fixed size and centred, so wider screens show more bulbs instead
 * of scaling them up (which used to push them out of the strip and clip them).
 */
const WIDTH = 4000 // wider than any screen we expect
const HEIGHT = 80
const SPACING = 68
const SWAG = 380 // one dip of the wire
const COLORS = ['#ffb627', '#ff4f79', '#2ec4a6', '#fff6e3', '#8f7cff']

const wireY = (x: number) => 22 + 22 * Math.abs(Math.sin((x / SWAG) * Math.PI))

const WIRE = Array.from({ length: WIDTH / 20 + 1 }, (_, i) => {
  const x = i * 20
  return `${i === 0 ? 'M' : 'L'}${x} ${wireY(x).toFixed(1)}`
}).join(' ')

const BULBS = Array.from({ length: Math.floor(WIDTH / SPACING) }, (_, i) => ({
  x: (i + 0.5) * SPACING,
  color: COLORS[i % COLORS.length],
  duration: 2.2 + (i % 4) * 0.5,
  delay: (i * 0.37) % 2,
}))

export function StringLights() {
  return (
    <div
      aria-hidden
      data-string-lights
      className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden"
    >
      <svg
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="absolute top-0 left-1/2 max-w-none -translate-x-1/2"
      >
        <path
          d={WIRE}
          fill="none"
          stroke="rgb(255 255 255 / 0.18)"
          strokeWidth="1.5"
        />
        {BULBS.map(({ x, color, duration, delay }) => (
          <g key={x} transform={`translate(${x} ${wireY(x) + 6})`}>
            <circle r="8" fill={color} opacity="0.18" />
            <ellipse
              rx="4.5"
              ry="6.5"
              fill={color}
              style={{
                animation: `twinkle ${duration}s ease-in-out ${delay}s infinite`,
              }}
            />
          </g>
        ))}
      </svg>
    </div>
  )
}
