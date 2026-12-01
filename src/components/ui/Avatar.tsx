/**
 * Member photo with an initial fallback. `tone` picks the fallback styling:
 * kraft paper for the admin, bright and playful for the member side.
 */
export function Avatar({
  name,
  imageUrl,
  size = 48,
  tone = 'paper',
}: {
  name: string
  imageUrl: string | null
  size?: number
  tone?: 'paper' | 'party'
}) {
  const style = { width: size, height: size }
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        style={style}
        className="shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-black/10"
      />
    )
  }
  return (
    <span
      aria-hidden
      style={{ ...style, fontSize: size * 0.42 }}
      className={`grid shrink-0 place-items-center rounded-full ${
        tone === 'party'
          ? 'bg-paper font-play font-extrabold text-night-3'
          : 'bg-kraft font-display font-semibold text-ink-soft'
      }`}
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
