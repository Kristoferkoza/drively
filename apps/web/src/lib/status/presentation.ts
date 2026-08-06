import type { BadgeVariant } from '@/components/ui/badge';

/**
 * How one status looks on screen.
 *
 * Label and tone live in a single record per domain, so a status added to one
 * of them cannot be forgotten in the other. Two parallel switch statements
 * allowed exactly that, and the compiler said nothing because each of them was
 * exhaustive on its own.
 */
export interface StatusPresentation {
    label: string;
    variant: BadgeVariant;
}
