/**
 * The game's sound effects and music as plain data: arcade-style beeps made by
 * the browser, so there are no audio files and nothing to license. All original.
 */
export type Step =
  | {
      kind: 'tone'
      wave: 'sine' | 'square' | 'triangle' | 'sawtooth'
      /** Hz. With `to`, the pitch slides. */
      freq: number
      to?: number
      /** Seconds from the start of the sound. */
      at: number
      dur: number
      gain: number
    }
  | { kind: 'noise'; freq: number; at: number; dur: number; gain: number }

const tone = (
  wave: Extract<Step, { kind: 'tone' }>['wave'],
  freq: number,
  at: number,
  dur: number,
  gain: number,
  to?: number,
): Step => ({ kind: 'tone', wave, freq, to, at, dur, gain })

const noise = (at: number, dur: number, gain: number, freq = 3200): Step => ({
  kind: 'noise',
  freq,
  at,
  dur,
  gain,
})

/** Notes played one after another. */
const run = (
  wave: Extract<Step, { kind: 'tone' }>['wave'],
  freqs: Array<number>,
  gap: number,
  dur: number,
  gain: number,
  start = 0,
): Array<Step> =>
  freqs.map((freq, i) => tone(wave, freq, start + i * gap, dur, gain))

// Note frequencies (Hz).
const C5 = 523.25
const E5 = 659.25
const G5 = 783.99
const A5 = 880
const B5 = 987.77
const C6 = 1046.5
const E6 = 1318.51
const G6 = 1567.98
const C7 = 2093

export const SOUNDS = {
  /** Any button. */
  tap: [tone('square', 520, 0, 0.06, 0.06, 780)],
  /** Moving between rule steps. */
  step: [noise(0, 0.09, 0.05, 1800), tone('triangle', 440, 0, 0.09, 0.1, 880)],
  back: [tone('triangle', 700, 0, 0.09, 0.09, 380)],
  /** Choosing who you are: a coin. */
  select: [
    tone('square', B5, 0, 0.07, 0.07),
    tone('square', E6, 0.07, 0.28, 0.07),
  ],
  /** One PIN digit; the engine raises the pitch for each. */
  key: [tone('square', 440, 0, 0.05, 0.06)],
  erase: [tone('square', 300, 0, 0.05, 0.05, 220)],
  error: [
    tone('sawtooth', 196, 0, 0.16, 0.09, 150),
    tone('sawtooth', 147, 0.17, 0.26, 0.09, 98),
  ],
  /** Signed in: level up. */
  success: run('square', [C5, E5, G5, C6], 0.07, 0.14, 0.07),
  fold: [noise(0, 0.18, 0.2), tone('triangle', 330, 0.02, 0.1, 0.05, 180)],
  shuffle: Array.from({ length: 12 }, (_, i) => [
    noise(i * 0.16, 0.09, 0.16),
    tone('triangle', 300 + (i % 4) * 70, i * 0.16, 0.05, 0.05),
  ]).flat(),
  /** Picking a slip: power-up, then rising ticks while it opens. */
  pick: [
    tone('square', 330, 0, 0.22, 0.07, 990),
    ...Array.from({ length: 10 }, (_, i) =>
      tone('square', 600 + i * 55, 0.34 + i * 0.12, 0.04, 0.05),
    ),
  ],
  reveal: [
    ...run('square', [C5, E5, G5, C6, G5, C6], 0.09, 0.16, 0.07),
    ...run('triangle', [E6, G6, C7], 0.06, 0.3, 0.06, 0.58),
    tone('triangle', C5, 0.54, 0.7, 0.1),
  ],
  drumroll: [
    ...Array.from({ length: 18 }, (_, i) =>
      noise(i * 0.055, 0.045, 0.05 + i * 0.006, 240),
    ),
    noise(1.02, 0.25, 0.2, 900),
  ],
  save: run('triangle', [A5, C6, E6], 0.06, 0.16, 0.09),
  open: [tone('triangle', 420, 0, 0.09, 0.08, 840)],
  toggleOn: run('square', [E5, B5], 0.06, 0.08, 0.06),
  toggleOff: run('square', [B5, E5], 0.06, 0.08, 0.06),
} satisfies Record<string, Array<Step>>

export type SoundName = keyof typeof SOUNDS

/** Frequency raised by a number of semitones. */
export const transpose = (freq: number, semitones: number): number =>
  freq * 2 ** (semitones / 12)

export const MUSIC_BPM = 112
const _ = 0 // a rest

/** An eight-bar loop in eighth notes: a bouncy original tune and its bass. */
export const MUSIC = {
  melody: [
    [E5, _, G5, E5, C5, _, E5, G5],
    [A5, _, G5, E5, G5, _, _, _],
    [698.46, _, A5, 698.46, 587.33, _, 698.46, A5],
    [B5, _, A5, G5, A5, _, B5, _],
    [C6, _, B5, G5, E5, _, G5, B5],
    [C6, _, A5, E5, A5, _, _, _],
    [698.46, G5, A5, _, G5, 698.46, E5, 587.33],
    [C5, _, E5, _, C5, _, _, _],
  ].flat(),
  /** One bass note per beat. */
  bass: [
    [130.81, 196, 130.81, 196],
    [110, 164.81, 110, 164.81],
    [146.83, 220, 146.83, 220],
    [98, 146.83, 98, 146.83],
    [130.81, 196, 130.81, 196],
    [110, 164.81, 110, 164.81],
    [174.61, 130.81, 98, 146.83],
    [130.81, 196, 130.81, _],
  ].flat(),
}
