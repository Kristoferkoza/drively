import { ChevronRight } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Progress } from '@/components/ui/progress';

import { clamp } from '@/utils/math';

import type { TheoryModule } from '../lib/types';

interface CategoryListItemProps {
    module: TheoryModule;
    onClick: () => void;
}

export const CategoryListItem = ({
    module,
    onClick,
}: CategoryListItemProps) => {
    const { name, description, totalQuestions, icon, iconColor } = module;

    const safeTotal = Math.max(0, totalQuestions);
    const safeCompleted = clamp(module.completedQuestions, 0, safeTotal);
    const progress =
        safeTotal === 0 ? 0 : Math.round((safeCompleted / safeTotal) * 100);

    const isStarted = safeCompleted > 0;
    const isComplete = safeTotal > 0 && safeCompleted === safeTotal;

    const currentIconColor = isComplete
        ? 'green'
        : isStarted
          ? iconColor
          : 'gray';

    return (
        <button
            type="button"
            onClick={onClick}
            className="group border-border bg-card hover:border-primary hover:bg-accent/20 w-full rounded-lg border p-4 text-left transition-all focus-ring"
        >
            <div className="flex items-center gap-4">
                <BgIcon
                    icon={icon}
                    color={currentIconColor}
                    size="xl"
                    className="rounded-xl"
                />

                <div className="space-y-2 w-full">
                    <div className="flex items-baseline justify-between gap-2">
                        <h3 className="font-bold">{name}</h3>

                        <span className="text-muted-foreground shrink-0 text-xs font-bold">
                            {safeCompleted}/{safeTotal}
                        </span>
                    </div>

                    <p className="text-muted-foreground line-clamp-2 text-xs">
                        {description}
                    </p>

                    <div className="flex items-center gap-3">
                        <Progress value={progress} className="h-2 flex-1" />

                        <span className="text-right text-xs font-bold">
                            {progress}%
                        </span>
                    </div>
                </div>

                <ChevronRight className="text-muted-foreground group-hover:text-primary size-5 shrink-0 transition-all group-hover:translate-x-0.5" />
            </div>
        </button>
    );
};
