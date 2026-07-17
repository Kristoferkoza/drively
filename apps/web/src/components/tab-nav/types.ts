import type { LucideIcon } from 'lucide-react';

export interface TabOption {
    value: string;
    label: string;
    icon: LucideIcon;
    href?: string;
    exact?: boolean;
    /** Number of unread/pending items displayed next to the tab. */
    badge?: number;
}
