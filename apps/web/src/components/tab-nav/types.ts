import type { LucideIcon } from 'lucide-react';

export interface TabOption {
    value: string;
    label: string;
    icon: LucideIcon;
    href?: string;
    exact?: boolean;
    /** Liczba nieprzeczytanych/oczekujacych elementow pokazywana przy tabie. */
    badge?: number;
}
