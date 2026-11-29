/**
 * Repeatable "randomness" for mock readings. The same seed and position
 * always give the same number, so every page load and every test sees the
 * same chart. `Math.random` is never used in the mock.
 */

/** A 32-bit hash of a text (FNV-1a). */
function hashText(text: string): number {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** One step of the mulberry32 generator: a number from 0 to just under 1. */
function mulberry32(seed: number): number {
  let value = (seed + 0x6d2b79f5) | 0;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
}

/**
 * A repeatable wobble from -1 to 1 for a seed (an instance id) at a
 * position (a minute number). Small and even, like real sensor noise.
 */
export function jitter(seed: string, position: number): number {
  return mulberry32(hashText(seed) ^ Math.trunc(position)) * 2 - 1;
}
