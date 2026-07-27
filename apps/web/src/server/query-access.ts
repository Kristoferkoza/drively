// L26-DS-04: a missing permission is NOT an empty state (DESIGN.md §6).
// The sentinel is a plain frozen object: it must survive serialization across
// the RSC boundary (a Symbol would not survive it), so the guard checks the
// shape, not reference identity.

export interface Forbidden {
    readonly forbidden: true;
}

export const FORBIDDEN: Forbidden = Object.freeze({ forbidden: true });

export const isForbidden = (value: unknown): value is Forbidden =>
    typeof value === 'object' &&
    value !== null &&
    (value as { forbidden?: unknown }).forbidden === true;
