import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { Button } from '@/components/ui/button';

interface PublicGuideHeaderProps {
    title: string;
    description: string;
    /** Where a reader who finished this page should go next. */
    action?: { href: string; label: string };
}

// Not `DashboardHeader`: that opens with a link back to a panel this reader has
// never seen. At the top of an article the only thing worth offering is the next
// step, not a way back into a hub.
export const PublicGuideHeader = ({
    title,
    description,
    action,
}: PublicGuideHeaderProps) => (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-3xl space-y-2">
            <Heading level={1}>{title}</Heading>
            <p className="text-muted-foreground">{description}</p>
        </div>

        {action && (
            <Button
                asChild
                size="sm"
                variant="outline"
                icon={ArrowRight}
                iconPosition="end"
            >
                <Link href={action.href}>{action.label}</Link>
            </Button>
        )}
    </header>
);
