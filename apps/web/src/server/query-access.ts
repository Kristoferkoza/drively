// A missing permission is not an empty state (DESIGN.md, pt. 6). The sentinel is
// a plain frozen object so it survives the RSC boundary, which a Symbol would not,
// so the guard checks the shape rather than reference identity.

export interface Forbidden {
    readonly forbidden: true;
}

export const FORBIDDEN: Forbidden = Object.freeze({ forbidden: true });

export const isForbidden = (value: unknown): value is Forbidden =>
    typeof value === 'object' &&
    value !== null &&
    (value as { forbidden?: unknown }).forbidden === true;
