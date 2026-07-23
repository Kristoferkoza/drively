// L26-DS-04: brak uprawnienia NIE jest pustym stanem (DESIGN.md §6).
// Sentinel jest zwykłym, zamrożonym obiektem — musi przetrwać serializację na
// granicy RSC (Symbol by jej nie przeżył), więc strażnik sprawdza kształt,
// nie tożsamość referencji.

export interface Forbidden {
    readonly forbidden: true;
}

export const FORBIDDEN: Forbidden = Object.freeze({ forbidden: true });

export const isForbidden = (value: unknown): value is Forbidden =>
    typeof value === 'object' &&
    value !== null &&
    (value as { forbidden?: unknown }).forbidden === true;
