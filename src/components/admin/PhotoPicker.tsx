import { useServerFn } from '@tanstack/react-start'
import { useId, useRef, useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { TextField } from '#/components/ui/Field'
import { resizeToSquare } from '#/lib/resize-image'
import { uploadParticipantPhoto } from '#/server/functions/admin.functions'

/**
 * With R2 configured: pick a photo, it's cropped/resized in the browser and
 * uploaded, and the resulting URL goes back to the form. Without R2: paste an
 * https image URL instead.
 */
export function PhotoPicker({
  name,
  value,
  onChange,
  uploadsEnabled,
}: {
  name: string
  value: string | null
  onChange: (url: string | null) => void
  uploadsEnabled: boolean
}) {
  const upload = useServerFn(uploadParticipantPhoto)
  const inputRef = useRef<HTMLInputElement>(null)
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!uploadsEnabled) {
    return (
      <TextField
        label="Photo URL"
        hint="Uploads switch on once R2 is set up"
        type="url"
        placeholder="https://…"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value.trim() || null)}
      />
    )
  }

  return (
    <div>
      <span id={id} className="mb-1.5 block text-sm font-medium text-moon">
        Photo
      </span>
      <div
        role="group"
        aria-labelledby={id}
        className="flex flex-wrap items-center gap-3"
      >
        <Avatar name={name || '?'} imageUrl={value} size={56} />
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/heic"
          className="sr-only"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            setBusy(true)
            setError(null)
            try {
              const blob = await resizeToSquare(file)
              const form = new FormData()
              form.append(
                'photo',
                new File([blob], 'photo', { type: blob.type }),
              )
              const result = await upload({ data: form })
              if (result.ok) onChange(result.url)
              else setError(result.error)
            } catch {
              setError('Couldn’t read that photo. Try a JPG or PNG.')
            } finally {
              setBusy(false)
            }
          }}
        />
        <Button busy={busy} onClick={() => inputRef.current?.click()}>
          {value ? 'Change photo' : 'Add photo'}
        </Button>
        {value && !busy ? (
          <Button variant="ghost" onClick={() => onChange(null)}>
            Remove
          </Button>
        ) : null}
      </div>
      {error ? (
        <p className="mt-1.5 text-[13px] text-hibiscus-soft">{error}</p>
      ) : null}
    </div>
  )
}
