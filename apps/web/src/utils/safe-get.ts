import type { Optional } from '@/types/helpers';

// prettier-ignore
export const safeGet = <T, K extends keyof T>(obj: T, key: Optional<K>): T[K] | null => {
    // Only an absent key is absent. A falsy-but-real key (array index 0, the
    // empty string) is a key like any other, and `!key` used to reject it,
    // which made the first element of every array unreachable.
    if (key === null || key === undefined) return null;
    if (!Object.prototype.hasOwnProperty.call(obj, key)) return null;

    // eslint-disable-next-line security/detect-object-injection -- key is verified against own properties before indexed access.
    return obj[key];
};
