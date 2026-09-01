import type { ReactNode } from 'react';
import Link from 'next/link';

import { ArrowRight, type LucideIcon } from 'lucide-react';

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
    /**
     * One card per view carries the section marker, and the home screen gives
     * it to whichever block came out on top (DESIGN.md).
     */
    marker?: boolean;
    children: ReactNode;
}

/**
 * The shell every block on the home screen draws: sign tile, eyebrow and
 * title, then whatever the block has to say, then one call to action.
 *
 * Named for its screen rather than the generic "ProgressCard", which already
 * exists under teoria/ and is a different component.
 */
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
                <h2 className="font-heading text-xl font-bold">{title}</h2>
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
