import { Badge } from '@/components/ui/badge';

import type { Category } from '@/lib/category';

export const SchoolCategories = ({
    categories,
    selectedCategory,
}: {
    categories: string[];
    selectedCategory: Category;
}) => (
    <div className="flex flex-wrap gap-2">
        {categories.slice(0, 4).map((c) => (
            <Badge
                key={c}
                variant="default"
                className={
                    c === selectedCategory
                        ? 'bg-secondary hover:bg-secondary/90 font-bold text-white'
                        : ''
                }
            >
                {c}
            </Badge>
        ))}
        {categories.length > 4 && <Badge>+{categories.length - 4}</Badge>}
    </div>
);
