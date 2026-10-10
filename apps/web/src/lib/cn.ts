import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Our own font sizes (globals.css): unknown, `text-label` read as a colour and lost
// to `text-muted-foreground`, so every tile label rendered at 16px instead of 10px.
const twMerge = extendTailwindMerge({
    extend: { theme: { text: ['xxs', 'label'] } },
});

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}
