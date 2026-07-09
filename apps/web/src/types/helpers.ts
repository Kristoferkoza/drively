/**
 * Extracts keys from type T where the property type extends V
 *
 * @example
 * type User = { name: string; email: string | null };
 * type StringKeys = ExtractKeys<User, string>; // 'name'
 * type NullableStringKeys = ExtractKeys<User, string | null>; // 'name' | 'email'
 */
export type ExtractKeys<T, V> = {
    [K in keyof T]: T[K] extends V ? K : never;
}[keyof T];

export type Optional<T> = T | null | undefined;
