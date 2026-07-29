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

/**
 * One resource block on the branch screen: staff, fleet or lessons.
 *
 * A missing permission is not an empty state (DESIGN.md §6), and on this screen
 * the difference matters more than usual: "the branch has no vehicles" and "you
 * may not see vehicles" would otherwise look identical, and the first is a fact
 * about the school while the second is a fact about the reader.
 */
export const BranchResourceSection = ({
    label,
    canView,
    hint,
    children,
}: BranchResourceSectionProps) => (
    <section className="space-y-2">
        <SectionHeader label={label} headingTag="h3" />
        {hint ? <p className="text-muted-foreground text-sm">{hint}</p> : null}
        {canView ? (
            <Card>
                <CardContent className="p-0">{children}</CardContent>
            </Card>
        ) : (
            <ForbiddenState variant="inline" titleAs="p" />
        )}
    </section>
);
