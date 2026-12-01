import { useServerFn } from '@tanstack/react-start'
import { useEffect, useState } from 'react'
import { Button } from '#/components/ui/Button'
import { FormMessage, TextAreaField, TextField } from '#/components/ui/Field'
import { uploadParticipantPhoto } from '#/server/functions/admin.functions'
import { DEFAULT_GENDER } from '#/lib/gender'
import type { Gender } from '#/lib/gender'
import { GenderField } from './GenderField'
import { PhotoPicker } from './PhotoPicker'
import { storedPhoto } from './photo-draft'
import type { AdminMember } from './shared'

export interface MemberFormValues {
  name: string
  imageUrl: string | null
  gender: Gender
  wishlist: string
  pin: string
}

/** Add (with PIN) or edit (PIN is reset separately) a member. */
export function MemberForm({
  member,
  uploadsEnabled,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  member?: AdminMember
  uploadsEnabled: boolean
  busy: boolean
  error: string | null
  onSubmit: (values: MemberFormValues) => void
  onCancel: () => void
}) {
  const upload = useServerFn(uploadParticipantPhoto)
  const [name, setName] = useState(member?.name ?? '')
  const [gender, setGender] = useState<Gender>(member?.gender ?? DEFAULT_GENDER)
  const [photo, setPhoto] = useState(() =>
    storedPhoto(member?.imageUrl ?? null),
  )
  const [wishlist, setWishlist] = useState(member?.wishlist ?? '')
  const [pin, setPin] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const isNew = !member

  // Free each preview once it's replaced or the form closes.
  const previewUrl = photo.pending?.previewUrl
  useEffect(() => {
    if (!previewUrl) return
    return () => URL.revokeObjectURL(previewUrl)
  }, [previewUrl])

  /** The URL to save, uploading the cropped photo first if there is one. */
  async function resolvePhoto(): Promise<{ url: string | null } | null> {
    if (!photo.pending) return { url: photo.url }
    setUploading(true)
    setUploadError(null)
    try {
      const form = new FormData()
      const { blob } = photo.pending
      form.append('photo', new File([blob], 'photo', { type: blob.type }))
      const result = await upload({ data: form })
      if (!result.ok) {
        setUploadError(result.error)
        return null
      }
      // Remembered, so a retry after a failed save doesn't upload twice.
      setPhoto(storedPhoto(result.url))
      return { url: result.url }
    } catch {
      setUploadError(
        'The photo didn’t upload. Check your connection and try again.',
      )
      return null
    } finally {
      setUploading(false)
    }
  }

  const problem = uploadError ?? error

  return (
    <form
      className="space-y-5"
      onSubmit={async (event) => {
        event.preventDefault()
        const resolved = await resolvePhoto()
        if (!resolved) return
        onSubmit({
          name: name.trim(),
          imageUrl: resolved.url,
          gender,
          wishlist: wishlist.trim(),
          pin,
        })
      }}
    >
      <TextField
        label="Name"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={40}
        required
        autoFocus={isNew}
      />
      <GenderField value={gender} onChange={setGender} />
      <PhotoPicker
        gender={gender}
        value={photo}
        onChange={(next) => {
          setUploadError(null)
          setPhoto(next)
        }}
        uploadsEnabled={uploadsEnabled}
      />
      {isNew ? (
        <TextField
          label="PIN"
          hint="4–8 digits. Share it with them privately."
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
          inputMode="numeric"
          autoComplete="off"
          pattern="\d{4,8}"
          minLength={4}
          maxLength={8}
          required
        />
      ) : null}
      <TextAreaField
        label="Wishlist"
        hint="Optional. Members can edit this too."
        value={wishlist}
        onChange={(event) => setWishlist(event.target.value)}
        maxLength={500}
      />
      {problem ? <FormMessage tone="error">{problem}</FormMessage> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" busy={busy || uploading}>
          {uploading ? 'Uploading…' : isNew ? 'Add member' : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}
