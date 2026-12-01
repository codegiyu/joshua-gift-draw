import { useId, useRef, useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { TextField } from '#/components/ui/Field'
import type { Gender } from '#/lib/gender'
import { PhotoCropper } from './PhotoCropper'
import { rejectSourceFile, storedPhoto } from './photo-draft'
import type { PhotoDraft } from './photo-draft'

/**
 * Choose or drop a photo, frame it in the cropper, and preview the result.
 * Nothing is uploaded here: the form uploads on Save. If the server has no
 * photo storage, it says so and offers an image link instead.
 */
export function PhotoPicker({
  gender,
  value,
  onChange,
  uploadsEnabled,
}: {
  gender: Gender
  value: PhotoDraft
  onChange: (draft: PhotoDraft) => void
  uploadsEnabled: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const labelId = useId()
  const [cropping, setCropping] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!uploadsEnabled) {
    return (
      <div>
        <p className="mb-3 rounded-xl bg-marigold/12 p-3 text-sm text-moon">
          Photo uploads are off because this server has no photo storage. Add
          all five <code className="text-marigold">R2_*</code> settings and
          redeploy. Until then you can paste an image link.
        </p>
        <TextField
          label="Photo link"
          type="url"
          placeholder="https://…"
          value={value.url ?? ''}
          onChange={(event) =>
            onChange(storedPhoto(event.target.value.trim() || null))
          }
        />
      </div>
    )
  }

  const shown = value.pending?.previewUrl ?? value.url

  function choose(file: File | undefined) {
    if (!file) return
    const problem = rejectSourceFile(file)
    setError(problem)
    if (!problem) setCropping(file)
  }

  return (
    <div>
      <span id={labelId} className="mb-1.5 block text-sm font-medium">
        Photo
      </span>
      <div
        role="group"
        aria-labelledby={labelId}
        onDragOver={(event) => {
          event.preventDefault()
          setDragging(true)
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node)) {
            setDragging(false)
          }
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          choose(event.dataTransfer.files[0])
        }}
        className={`flex flex-col items-center gap-3 rounded-2xl text-center sm:flex-row sm:gap-4 sm:text-left border border-dashed p-4 transition-colors ${
          dragging ? 'border-marigold bg-marigold/10' : 'border-white/20'
        }`}
      >
        <Avatar gender={gender} imageUrl={shown} size={88} />
        <div className="min-w-0 sm:flex-1">
          <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button onClick={() => inputRef.current?.click()}>
              {shown ? 'Change photo' : 'Upload photo'}
            </Button>
            {value.pending ? (
              <Button
                variant="ghost"
                onClick={() => setCropping(value.pending?.source ?? null)}
              >
                Adjust crop
              </Button>
            ) : null}
            {shown ? (
              <Button
                variant="ghost"
                onClick={() => onChange(storedPhoto(null))}
              >
                Remove photo
              </Button>
            ) : null}
          </div>
          <p className="mt-2 text-[13px] text-moon-faint">
            {value.pending
              ? 'Ready. It uploads when you save.'
              : 'JPG, PNG or WebP. You can also drop a photo here.'}
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          // No HEIC here, so iPhones hand over a JPEG that every browser can open.
          accept="image/jpeg,image/png,image/webp"
          aria-label="Photo file"
          tabIndex={-1}
          className="sr-only"
          onChange={(event) => {
            choose(event.target.files?.[0])
            // Lets the same file be chosen again.
            event.target.value = ''
          }}
        />
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-[13px] text-hibiscus-soft">
          {error}
        </p>
      ) : null}

      {cropping ? (
        <PhotoCropper
          file={cropping}
          onCancel={() => setCropping(null)}
          onCropped={(blob) => {
            onChange({
              url: value.url,
              pending: {
                source: cropping,
                blob,
                previewUrl: URL.createObjectURL(blob),
              },
            })
            setCropping(null)
          }}
        />
      ) : null}
    </div>
  )
}
