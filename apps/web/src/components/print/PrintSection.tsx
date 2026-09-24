import type { ReactNode } from 'react';

import { DetailItem, DetailList } from '@/components/detail-list';

export interface PrintRow {
    label: string;
    value: string | number;
}

export const PrintSection = ({
    title,
    children,
}: {
    title: string;
    children: ReactNode;
}) => (
    <section className="print-section">
        <h2>{title}</h2>
        {children}
    </section>
);

export const PrintRows = ({ rows }: { rows: readonly PrintRow[] }) => (
    <DetailList unstyled className="print-rows">
        {rows.map((row) => (
            <DetailItem
                key={row.label}
                label={row.label}
                className="print-row"
                unstyled
            >
                {row.value}
            </DetailItem>
        ))}
    </DetailList>
);
