// Minimal className joiner. No tailwind-merge: NativeWind resolves same-property
// conflicts by class order, and our primitives keep defaults first, overrides last.
export const cn = (...classes: Array<string | false | null | undefined>) =>
    classes.filter(Boolean).join(' ');
