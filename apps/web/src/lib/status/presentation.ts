import type { BadgeVariant } from '@/components/ui/badge';

// Label and tone in one record per domain, so a status added to one cannot be
// forgotten in the other. Two parallel switches allowed exactly that, and the
// compiler said nothing because each was exhaustive on its own.
export interface StatusPresentation {
    label: string;
    variant: BadgeVariant;
}
