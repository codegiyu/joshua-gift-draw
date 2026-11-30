import { randomBytes } from 'node:crypto'
import type { Rng } from './engine'

/**
 * Crypto-backed randomness in [0, 1), so nobody can predict a draw from
 * Math.random's state. 48 random bits fit exactly in a double's mantissa.
 */
export const secureRng: Rng = () => randomBytes(6).readUIntBE(0, 6) / 2 ** 48
