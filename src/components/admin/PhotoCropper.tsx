import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Cropper from 'react-easy-crop'
import { Button } from '#/components/ui/Button'
import { cropToSquare } from '#/lib/crop-image'
import type { CropArea } from '#/lib/crop-image'

const MAX_ZOOM = 4

/**
 * Square crop with a round guide (photos show as circles). Drag to move;
 * pinch, scroll or use the slider to zoom; arrow keys nudge the photo.
 */
export function PhotoCropper({
  file,
  onCancel,
  onCropped,
}: {
  file: File
  onCancel: () => void
  onCropped: (blob: Blob) => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<CropArea | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const url = URL.createObjectURL(file)
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  async function confirm() {
    if (!area) return
    setBusy(true)
    setError(null)
    try {
      onCropped(await cropToSquare(file, area))
    } catch {
      setError('Couldn’t process that photo. Try another one.')
      setBusy(false)
    }
  }

  // Rendered outside the member form, so Enter in here can't submit it.
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby="crop-title"
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
      className="m-auto w-[min(30rem,calc(100vw-1.5rem))] rounded-3xl bg-night-2 p-0 text-moon shadow-panel"
    >
      <div className="p-5 sm:p-6">
        <h2
          id="crop-title"
          className="font-play text-2xl font-extrabold tracking-tight"
        >
          Frame the photo
        </h2>
        <p className="mt-1 text-sm text-moon-soft">
          Drag to move. Pinch, scroll or use the slider to zoom.
        </p>

        <div className="relative mt-4 aspect-square max-h-[55dvh] w-full overflow-hidden rounded-2xl bg-night">
          {src ? (
            <Cropper
              image={src}
              crop={crop}
              zoom={zoom}
              aspect={1}
              maxZoom={MAX_ZOOM}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, pixels) => setArea(pixels)}
              mediaProps={{
                alt: 'The photo being cropped',
                onError: () =>
                  setError(
                    'This browser can’t open that file. Use a JPG, PNG or WebP photo.',
                  ),
              }}
              cropperProps={{
                'aria-label':
                  'Photo position. Use the arrow keys to move the photo.',
              }}
            />
          ) : null}
        </div>

        <label className="mt-4 flex items-center gap-3 text-sm font-medium">
          Zoom
          <input
            type="range"
            min={1}
            max={MAX_ZOOM}
            step={0.01}
            value={zoom}
            onChange={(event) => setZoom(Number(event.target.value))}
            className="h-11 flex-1 accent-marigold"
          />
        </label>

        {error ? (
          <p role="alert" className="mt-2 text-sm text-hibiscus-soft">
            {error}
          </p>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            variant="primary"
            busy={busy}
            disabled={!area || error !== null}
            onClick={confirm}
          >
            Use photo
          </Button>
        </div>
      </div>
    </dialog>,
    document.body,
  )
}
