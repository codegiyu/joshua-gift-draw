import { useState } from 'react'
import { Button } from '#/components/ui/Button'
import { FormMessage, TextAreaField, TextField } from '#/components/ui/Field'
import { PhotoPicker } from './PhotoPicker'
import type { AdminMember } from './shared'

export interface MemberFormValues {
  name: string
  imageUrl: string | null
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
  const [name, setName] = useState(member?.name ?? '')
  const [imageUrl, setImageUrl] = useState<string | null>(
    member?.imageUrl ?? null,
  )
  const [wishlist, setWishlist] = useState(member?.wishlist ?? '')
  const [pin, setPin] = useState('')
  const isNew = !member

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit({
          name: name.trim(),
          imageUrl,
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
      <PhotoPicker
        name={name}
        value={imageUrl}
        onChange={setImageUrl}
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
      {error ? <FormMessage tone="error">{error}</FormMessage> : null}
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" busy={busy}>
          {isNew ? 'Add member' : 'Save changes'}
        </Button>
      </div>
    </form>
  )
}
