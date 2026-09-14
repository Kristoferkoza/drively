import type { ReactNode } from 'react';
import Link from 'next/link';

import { ArrowRight, type LucideIcon } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { SignTile } from '@/components/brand';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface HomeBlockCardProps {
    icon: LucideIcon;
    /** The caps line above the title, naming what the block is about. */
    eyebrow: string;
    title: string;
    actionLabel: string;
    actionHref: string;
    /** One card per view carries the section marker (DESIGN.md); here it goes to the top block. */
    marker?: boolean;
    children: ReactNode;
}

/** Named for its screen: the generic `ProgressCard` already exists under teoria/ and differs. */
export const HomeBlockCard = ({
    icon,
    eyebrow,
    title,
    actionLabel,
    actionHref,
    marker = false,
    children,
}: HomeBlockCardProps) => (
    <Card className="flex flex-col p-6" marker={marker}>
        <div className="flex items-start gap-4">
            <SignTile icon={icon} variant="soft" size="sm" />
            <div className="min-w-0 flex-1">
                <p className="font-heading text-label text-muted-foreground uppercase">
                    {eyebrow}
                </p>
                <Heading level={2}>{title}</Heading>
            </div>
        </div>

        {children}

        <Button
            className="group mt-6 self-start"
            asChild
            icon={ArrowRight}
            iconPosition="end"
            iconClassName="size-4 shrink-0 transition-transform group-hover:translate-x-1"
        >
            <Link href={actionHref}>{actionLabel}</Link>
        </Button>
    </Card>
);
