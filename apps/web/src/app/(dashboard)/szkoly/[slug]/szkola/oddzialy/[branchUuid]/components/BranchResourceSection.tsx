import type { ReactNode } from 'react';

import { ForbiddenState } from '@/components/ForbiddenState';
import { SectionHeader } from '@/components/SectionHeader';
import { Card, CardContent } from '@/components/ui/card';

interface BranchResourceSectionProps {
    label: string;
    /** Whether the viewer's role covers this resource at all. */
    canView: boolean;
    /** One line under the heading, e.g. what "belongs to this branch" means. */
    hint?: string;
    children: ReactNode;
}

// A missing permission is not an empty state: no vehicles here is a fact about
// the school, may-not-see-vehicles is a fact about the reader.
export const BranchResourceSection = ({
    label,
    canView,
    hint,
    children,
}: BranchResourceSectionProps) => (
    <section className="space-y-2">
        <SectionHeader label={label} headingTag="h3" />
        {hint && <p className="text-muted-foreground text-sm">{hint}</p>}
        {canView ? (
            <Card>
                <CardContent className="p-0">{children}</CardContent>
            </Card>
        ) : (
            <ForbiddenState variant="inline" titleAs="p" />
        )}
    </section>
);
