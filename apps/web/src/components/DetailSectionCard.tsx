import type { ReactNode } from 'react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface DetailSectionCardProps {
    /** The title row: a `DetailSectionTitle`, alone or beside its description and action. */
    header: ReactNode;
    children?: ReactNode;
    /** The looser rhythm for a section whose blocks are forms or long lists. */
    loose?: boolean;
    /** An anchor a link elsewhere on the page lands on. */
    id?: string;
    /** The edge of the section a reader should look at first. */
    summary?: boolean;
}

/** A subsection of a detail page, with the panel's 16 px padding set once. */
export const DetailSectionCard = ({
    header,
    children,
    loose = false,
    id,
    summary = false,
}: DetailSectionCardProps) => (
    <Card
        id={id}
        variant={summary ? 'summary' : 'default'}
        className={cn(id && 'scroll-mt-24')}
    >
        {/* One header block: the header's two-row grid would add an empty row and its gap. */}
        <CardHeader className={cn('block p-4', children && 'pb-0')}>
            {header}
        </CardHeader>
        {children && (
            <CardContent
                className={cn(
                    'p-4',
                    loose ? 'space-y-4 pt-4' : 'space-y-3 pt-3',
                )}
            >
                {children}
            </CardContent>
        )}
    </Card>
);

/** The section's heading at the size the detail pages use. */
export const DetailSectionTitle = ({ children }: { children: ReactNode }) => (
    <CardTitle className="text-foreground text-sm">{children}</CardTitle>
);
