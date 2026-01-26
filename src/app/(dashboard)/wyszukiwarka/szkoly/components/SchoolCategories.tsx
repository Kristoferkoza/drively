import { Badge } from '@/components/ui/badge';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import type { Category } from '@/lib/category';

const MAX_VISIBLE = 4;

export const SchoolCategories = ({
    categories,
    selectedCategory,
}: {
    categories: Category[];
    selectedCategory: Category | null;
}) => {
    const hasSelected =
        !!selectedCategory && categories.includes(selectedCategory);

    let visible: string[] = [];

    if (!hasSelected) {
        visible = categories.slice(0, MAX_VISIBLE);
    } else {
        const first = categories.slice(0, MAX_VISIBLE);

        if (first.includes(selectedCategory!)) {
            visible = first;
        } else {
            const withoutSelected = categories.filter(
                (c) => c !== selectedCategory,
            );
            visible = [
                ...withoutSelected.slice(0, MAX_VISIBLE - 1),
                selectedCategory!,
            ];
        }
    }

    const visibleSet = new Set(visible);
    const hidden = categories.filter((c) => !visibleSet.has(c));

    return (
        <div className="flex flex-wrap gap-2">
            {visible.map((c) => (
                <Badge
                    key={c}
                    variant={c === selectedCategory ? 'secondary' : 'default'}
                >
                    {c}
                </Badge>
            ))}

            {hidden.length > 0 && (
                <TooltipProvider delayDuration={150}>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <Badge>+{hidden.length}</Badge>
                        </TooltipTrigger>

                        <TooltipContent className="max-w-xs">
                            <div className="flex flex-wrap gap-2">
                                {hidden.map((c) => (
                                    <Badge
                                        key={c}
                                        variant={
                                            c === selectedCategory
                                                ? 'secondary'
                                                : 'default'
                                        }
                                    >
                                        {c}
                                    </Badge>
                                ))}
                            </div>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider>
            )}
        </div>
    );
};
