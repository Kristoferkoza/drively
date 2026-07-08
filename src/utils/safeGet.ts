import type { Optional } from '@/types/helpers';

// prettier-ignore
export const safeGet = <T, K extends keyof T>(obj: T, key: Optional<K>): T[K] | null => {
    if (!key) return null;
    if (!Object.prototype.hasOwnProperty.call(obj, key)) return null;

    // eslint-disable-next-line security/detect-object-injection -- key is verified against own properties before indexed access.
    return obj[key];
};
