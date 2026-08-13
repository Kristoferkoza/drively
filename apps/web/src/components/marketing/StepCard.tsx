import type { LucideIcon } from 'lucide-react';

import { SignTile } from '@/components/brand';

interface StepCardProps {
    /** Ordinal shown as a faded watermark, e.g. "01". */
    stepNumber: string;
    title: string;
    description: string;
    icon: LucideIcon;
}

/**
 * One numbered step in a "how it works" sequence: a SignTile icon, a faded
 * ordinal watermark, a title and a description. Meant for a divided row so the
 * steps read as one connected sequence. Shared by every logged-out page that
 * explains a process.
 */
export const StepCard = ({
    stepNumber,
    title,
    description,
    icon,
}: StepCardProps) => (
    <div className="relative px-8 py-10 lg:px-10">
        <span
            className="font-heading text-info-text/15 pointer-events-none absolute top-6 right-6 text-6xl leading-none font-bold select-none"
            aria-hidden="true"
        >
            {stepNumber}
        </span>
        <SignTile icon={icon} variant="solid" size="lg" className="mb-5" />
        <h3 className="font-heading text-foreground mb-2 text-lg font-bold">
            {title}
        </h3>
        <p className="text-muted-foreground text-sm">{description}</p>
    </div>
);
