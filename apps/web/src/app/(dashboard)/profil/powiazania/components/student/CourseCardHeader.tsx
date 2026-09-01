import Link from 'next/link';

import { Building2 } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge, type BadgeVariant } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

interface CourseCardHeaderProps {
    category: string;
    title: string;
    href: string;
    isActive: boolean;
    badgeVariant: BadgeVariant;
    label: string;
    schoolName: string;
}

export const CourseCardHeader = ({
    category,
    title,
    href,
    isActive,
    badgeVariant,
    label,
    schoolName,
}: CourseCardHeaderProps) => (
    <div className="flex items-start gap-3">
        <div
            className={cn(
                'flex size-11 shrink-0 items-center justify-center rounded-md text-lg font-bold',
                isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
            )}
            aria-hidden="true"
        >
            {category}
        </div>

        <div>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {/* The link covers the card through the pseudo element, so
                    the whole card is clickable while assistive technology gets
                    one link named by the course rather than a clickable div.
                    Same recipe as the school card in search results. */}
                <h3 className="font-bold">
                    <Link
                        href={href}
                        className="focus-visible:focus-ring rounded-md after:absolute after:inset-0"
                    >
                        {title}
                    </Link>
                </h3>

                <Badge variant={badgeVariant}>{label}</Badge>
            </div>

            <IconText
                icon={Building2}
                className="text-muted-foreground gap-1 text-xs"
                iconClassName="size-3"
            >
                {schoolName}
            </IconText>
        </div>
    </div>
);
