import Link from 'next/link';

import { ChevronRight } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Progress } from '@/components/ui/progress';

import { calculatePercent, formatPercent } from '@/lib/formatters/number';
import { clamp } from '@/utils/math';

import type { TheoryModule } from '../lib/types';

interface CategoryListItemProps {
    module: TheoryModule;
    href: string;
}

export const CategoryListItem = ({ module, href }: CategoryListItemProps) => {
    const { name, description, totalQuestions, icon, iconColor } = module;

    const safeTotal = Math.max(0, totalQuestions);
    const safeCompleted = clamp(module.completedQuestions, 0, safeTotal);
    const progress = calculatePercent(safeCompleted, safeTotal);

    const isStarted = safeCompleted > 0;
    const isComplete = safeTotal > 0 && safeCompleted === safeTotal;

    const currentIconColor = isComplete
        ? 'green'
        : isStarted
          ? iconColor
          : 'gray';

    return (
        <Link
            href={href}
            className="group border-border bg-card hover:border-primary hover:bg-accent/20 focus-visible:focus-ring flex h-full w-full items-center gap-4 rounded-lg border p-4 text-left transition-all"
        >
            <BgIcon
                icon={icon}
                color={currentIconColor}
                size="xl"
                className="rounded-md"
            />

            <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-heading font-bold tracking-tight">
                        {name}
                    </h3>

                    <span className="text-muted-foreground shrink-0 text-xs font-bold">
                        {safeCompleted}/{safeTotal}
                    </span>
                </div>

                <p className="text-muted-foreground line-clamp-2 text-xs">
                    {description}
                </p>

                <div className="flex items-center gap-3">
                    <Progress
                        value={progress}
                        aria-label={`${name}: ${safeCompleted}/${safeTotal}`}
                        className="h-2 flex-1"
                    />

                    <span className="text-right text-xs font-bold">
                        {formatPercent(progress)}
                    </span>
                </div>
            </div>

            <ChevronRight className="text-muted-foreground group-hover:text-primary-text size-5 shrink-0 transition-all group-hover:translate-x-0.5" />
        </Link>
    );
};
