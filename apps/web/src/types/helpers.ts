// Keys of T whose property type extends V:
//   ExtractKeys<{ name: string; email: string | null }, string> // 'name'
export type ExtractKeys<T, V> = {
    [K in keyof T]: T[K] extends V ? K : never;
}[keyof T];

export type Optional<T> = T | null | undefined;
