/**
 * Pure draw logic: no I/O, no clock, randomness injected. The server calls this
 * inside a version-checked update so the result is decided server-side only.
 */

export type ParticipantId = string

export interface Assignment {
  giverId: ParticipantId
  recipientId: ParticipantId
}

export interface DrawState {
  participantIds: ReadonlyArray<ParticipantId>
  assignments: ReadonlyArray<Assignment>
}

/** Returns a float in [0, 1), like Math.random. */
export type Rng = () => number

/** Fewer than 3 and everyone can deduce who has them. */
export const MIN_PARTICIPANTS = 3

export type PickResult =
  | { ok: true; assignment: Assignment; alreadyDrawn: boolean }
  | {
      ok: false
      reason:
        'not-enough-participants' | 'unknown-participant' | 'no-valid-recipient'
    }

const canGiveTo = (giverId: ParticipantId, recipientId: ParticipantId) =>
  giverId !== recipientId

/**
 * True if every giver can still be matched to a distinct recipient they're
 * allowed to give to. Bipartite matching (Kuhn's algorithm): trivial at family
 * scale, and stays correct if exclusion rules (e.g. couples) are added later.
 */
export function canComplete(
  givers: ReadonlyArray<ParticipantId>,
  recipients: ReadonlyArray<ParticipantId>,
  allowed: (
    giverId: ParticipantId,
    recipientId: ParticipantId,
  ) => boolean = canGiveTo,
): boolean {
  if (givers.length !== recipients.length) return false
  const matchedGiverFor = new Map<ParticipantId, ParticipantId>()

  const tryAssign = (
    giver: ParticipantId,
    seen: Set<ParticipantId>,
  ): boolean => {
    for (const recipient of recipients) {
      if (!allowed(giver, recipient) || seen.has(recipient)) continue
      seen.add(recipient)
      const current = matchedGiverFor.get(recipient)
      if (current === undefined || tryAssign(current, seen)) {
        matchedGiverFor.set(recipient, giver)
        return true
      }
    }
    return false
  }

  return givers.every((giver) => tryAssign(giver, new Set()))
}

export function remaining(state: DrawState): {
  givers: Array<ParticipantId>
  recipients: Array<ParticipantId>
} {
  const gave = new Set(state.assignments.map((a) => a.giverId))
  const received = new Set(state.assignments.map((a) => a.recipientId))
  return {
    givers: state.participantIds.filter((id) => !gave.has(id)),
    recipients: state.participantIds.filter((id) => !received.has(id)),
  }
}

/**
 * Draws a recipient for `giverId`, choosing uniformly among recipients that
 * keep the rest of the draw completable. Idempotent: a giver who has already
 * drawn gets their existing assignment back.
 */
export function pickRecipient(
  state: DrawState,
  giverId: ParticipantId,
  rng: Rng,
): PickResult {
  if (state.participantIds.length < MIN_PARTICIPANTS) {
    return { ok: false, reason: 'not-enough-participants' }
  }
  if (!state.participantIds.includes(giverId)) {
    return { ok: false, reason: 'unknown-participant' }
  }

  const existing = state.assignments.find((a) => a.giverId === giverId)
  if (existing) return { ok: true, assignment: existing, alreadyDrawn: true }

  const { givers, recipients } = remaining(state)
  const otherGivers = givers.filter((id) => id !== giverId)

  const feasible = recipients.filter(
    (recipientId) =>
      canGiveTo(giverId, recipientId) &&
      canComplete(
        otherGivers,
        recipients.filter((id) => id !== recipientId),
      ),
  )

  if (feasible.length === 0) return { ok: false, reason: 'no-valid-recipient' }

  const index = Math.min(
    Math.floor(rng() * feasible.length),
    feasible.length - 1,
  )
  return {
    ok: true,
    assignment: { giverId, recipientId: feasible[index] },
    alreadyDrawn: false,
  }
}
