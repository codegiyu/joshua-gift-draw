import { useServerFn } from '@tanstack/react-start'
import { useState } from 'react'
import { Avatar } from '#/components/ui/Avatar'
import { Button } from '#/components/ui/Button'
import { ConfirmDialog } from '#/components/ui/ConfirmDialog'
import { FormMessage, TextField } from '#/components/ui/Field'
import {
  addParticipant,
  editParticipant,
  removeParticipant,
  resetPin,
} from '#/server/functions/admin.functions'
import { MemberForm } from './MemberForm'
import { card, useAdminAction } from './shared'
import type { AdminMember } from './shared'

type Mode =
  | { kind: 'idle' }
  | { kind: 'add' }
  | { kind: 'edit'; id: string }
  | { kind: 'pin'; id: string }

const lockedTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Lagos',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

export function MembersPanel({
  members,
  uploadsEnabled,
  listLocked,
}: {
  members: Array<AdminMember>
  uploadsEnabled: boolean
  listLocked: boolean
}) {
  const add = useServerFn(addParticipant)
  const edit = useServerFn(editParticipant)
  const remove = useServerFn(removeParticipant)
  const changePin = useServerFn(resetPin)
  const { run, pending, error, clearError } = useAdminAction()
  const [mode, setMode] = useState<Mode>({ kind: 'idle' })
  const [removing, setRemoving] = useState<AdminMember | null>(null)
  const [newPin, setNewPin] = useState('')
  const [notice, setNotice] = useState<string | null>(null)

  const setModeFresh = (next: Mode) => {
    clearError()
    setNotice(null)
    setNewPin('')
    setMode(next)
  }

  return (
    <div>
      <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
        <p className="text-[15px] text-moon-soft">
          {listLocked
            ? 'The draw has started, so members can be edited but not added or removed.'
            : `${members.length} in the draw`}
        </p>
        {!listLocked && mode.kind !== 'add' ? (
          <Button
            variant="primary"
            className="shrink-0"
            onClick={() => setModeFresh({ kind: 'add' })}
          >
            Add member
          </Button>
        ) : null}
      </div>
      {mode.kind === 'add' ? (
        <div className={`${card} mb-4 max-w-xl p-5 lg:p-6`}>
          <MemberForm
            uploadsEnabled={uploadsEnabled}
            busy={pending === 'add'}
            error={error}
            onCancel={() => setModeFresh({ kind: 'idle' })}
            onSubmit={async (values) => {
              const result = await run('add', () => add({ data: values }))
              if (result?.ok) setModeFresh({ kind: 'idle' })
            }}
          />
        </div>
      ) : null}

      {members.length === 0 && mode.kind !== 'add' ? (
        <div className={`${card} p-8 text-center`}>
          <p className="font-play text-xl font-extrabold">No members yet</p>
          <p className="mt-1 text-sm text-moon-faint">
            Add everyone taking part, with a photo and a PIN each.
          </p>
        </div>
      ) : null}

      <ul className="grid items-start gap-3 lg:gap-4 xl:grid-cols-2">
        {members.map((member) => {
          const editing = mode.kind === 'edit' && mode.id === member.id
          const pinning = mode.kind === 'pin' && mode.id === member.id
          return (
            <li key={member.id} className={`${card} p-4 lg:p-5`}>
              {editing ? (
                <MemberForm
                  member={member}
                  uploadsEnabled={uploadsEnabled}
                  busy={pending === 'edit'}
                  error={error}
                  onCancel={() => setModeFresh({ kind: 'idle' })}
                  onSubmit={async ({ name, imageUrl, gender, wishlist }) => {
                    const result = await run('edit', () =>
                      edit({
                        data: {
                          id: member.id,
                          name,
                          imageUrl,
                          gender,
                          wishlist,
                        },
                      }),
                    )
                    if (result?.ok) setModeFresh({ kind: 'idle' })
                  }}
                />
              ) : (
                <>
                  <div className="flex items-center gap-3.5">
                    <Avatar
                      gender={member.gender}
                      imageUrl={member.imageUrl}
                      size={48}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-2 text-base font-semibold">
                        {member.name}
                        {member.lockedUntil ? (
                          <span className="rounded-full bg-marigold/15 px-2 py-0.5 text-xs font-semibold text-marigold">
                            Locked until{' '}
                            {lockedTime.format(new Date(member.lockedUntil))}
                          </span>
                        ) : null}
                      </p>
                      <p className="truncate text-sm text-moon-faint">
                        {member.wishlist || 'No wishlist yet'}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1 border-t border-line pt-3">
                    <Button
                      variant="ghost"
                      onClick={() =>
                        setModeFresh({ kind: 'edit', id: member.id })
                      }
                    >
                      Edit
                    </Button>
                    <Button
                      variant="ghost"
                      onClick={() =>
                        setModeFresh({ kind: 'pin', id: member.id })
                      }
                    >
                      {member.lockedUntil ? 'Unlock / new PIN' : 'New PIN'}
                    </Button>
                    {!listLocked ? (
                      <Button
                        variant="ghost"
                        className="ml-auto hover:text-hibiscus-soft"
                        onClick={() => {
                          clearError()
                          setRemoving(member)
                        }}
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                  {pinning ? (
                    <form
                      className="mt-3 flex flex-wrap items-end gap-2"
                      onSubmit={async (event) => {
                        event.preventDefault()
                        const result = await run('pin', () =>
                          changePin({ data: { id: member.id, pin: newPin } }),
                        )
                        if (result?.ok) {
                          setMode({ kind: 'idle' })
                          setNewPin('')
                          setNotice(
                            `${member.name}’s PIN is changed and they’ve been signed out.`,
                          )
                        }
                      }}
                    >
                      <TextField
                        label={`New PIN for ${member.name}`}
                        value={newPin}
                        onChange={(event) =>
                          setNewPin(event.target.value.replace(/\D/g, ''))
                        }
                        inputMode="numeric"
                        autoComplete="off"
                        pattern="\d{4,8}"
                        minLength={4}
                        maxLength={8}
                        required
                        autoFocus
                        className="min-w-44 flex-1"
                      />
                      <Button
                        type="submit"
                        variant="primary"
                        busy={pending === 'pin'}
                      >
                        Set PIN
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setModeFresh({ kind: 'idle' })}
                      >
                        Cancel
                      </Button>
                      {error ? (
                        <div className="w-full">
                          <FormMessage tone="error">{error}</FormMessage>
                        </div>
                      ) : null}
                    </form>
                  ) : null}
                </>
              )}
            </li>
          )
        })}
      </ul>

      {notice ? (
        <div className="mt-3">
          <FormMessage tone="success">{notice}</FormMessage>
        </div>
      ) : null}

      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.name ?? ''}?`}
        confirmLabel="Remove"
        tone="danger"
        busy={pending === 'remove'}
        onClose={() => setRemoving(null)}
        onConfirm={async () => {
          if (!removing) return
          const target = removing
          await run('remove', () => remove({ data: { id: target.id } }))
          setRemoving(null)
        }}
      >
        They’ll be taken out of the draw and their photo deleted.
        {error ? (
          <span className="mt-2 block text-hibiscus-soft">{error}</span>
        ) : null}
      </ConfirmDialog>
    </div>
  )
}
