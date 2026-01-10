export const safeGet = <T, K extends keyof T>(obj: T, key: K) =>
    Object.prototype.hasOwnProperty.call(obj, key) ? obj[key as K] : null;
