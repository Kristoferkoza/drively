import type { ReactNode } from 'react';

interface RecordRowProps {
    /** `li` inside a list, a plain block otherwise. */
    as?: 'div' | 'li';
    children: ReactNode;
}

/** A record inside a detail card: its lines on the left, its status or actions on the right. No radius, as a row of its card (DESIGN.md). */
export const RecordRow = ({ as: Tag = 'div', children }: RecordRowProps) => (
    <Tag className="bg-muted/50 flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
        {children}
    </Tag>
);
