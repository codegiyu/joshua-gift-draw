import { defaultAvatar } from '#/lib/gender'
import type { Gender } from '#/lib/gender'

/** Member photo, or an "unknown person" picture until one is uploaded. */
export function Avatar({
  gender,
  imageUrl,
  size = 48,
}: {
  gender: Gender
  imageUrl: string | null
  size?: number
}) {
  return (
    <img
      // Names always appear beside the picture, so it's decorative.
      src={imageUrl ?? defaultAvatar(gender)}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      style={{ width: size, height: size }}
      className="shrink-0 rounded-full object-cover outline outline-1 -outline-offset-1 outline-white/15"
    />
  )
}
