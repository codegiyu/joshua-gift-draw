/** Member photo, with their initial on a paper disc when there's no photo. */
export function Avatar({
  name,
  imageUrl,
  size = 48,
}: {
  name: string
  imageUrl: string | null
  size?: number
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
        className="shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-white/15"
      />
    )
  }
  return (
    <span
      aria-hidden
      style={{ ...style, fontSize: size * 0.42 }}
      className="grid shrink-0 place-items-center rounded-full bg-paper font-play font-extrabold text-night-3"
    >
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
