import type { Optional } from '@/types/helpers';

// prettier-ignore
export const safeGet = <T, K extends keyof T>(obj: T, key: Optional<K>): T[K] | null => {
    if (!key) return null;
    if (!Object.prototype.hasOwnProperty.call(obj, key)) return null;

    return obj[key as K];
};
