import { XIcon } from 'lucide-react';

import type { ActiveFilterChip } from '../lib/filterTypes';

export const ActiveFilterBadge = ({
    label,
    onRemove,
}: Omit<ActiveFilterChip, 'key'>) => (
    <span className="border-primary/20 bg-primary/10 text-primary-text inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs">
        <span className="truncate">{label}</span>
        <button
            type="button"
            className="hover:bg-primary/15 focus-visible:ring-ring shrink-0 rounded-full p-0.5 text-current/70 transition-colors hover:text-current focus-visible:ring-2 focus-visible:outline-none"
            onClick={onRemove}
            aria-label={`Usuń filtr: ${label}`}
        >
            <XIcon className="size-3" aria-hidden="true" />
        </button>
    </span>
);
