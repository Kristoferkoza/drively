import { Badge } from '@/components/ui/badge';

import type { Category } from '@/lib/category';

export const SchoolCategories = ({
    categories,
    selectedCategory,
}: {
    categories: string[];
    selectedCategory: Category | null;
}) => (
    <div className="flex flex-wrap gap-2">
        {categories.slice(0, 4).map((c) => (
            <Badge
                key={c}
                variant={c === selectedCategory ? 'secondary' : 'default'}
            >
                {c}
            </Badge>
        ))}
        {categories.length > 4 && <Badge>+{categories.length - 4}</Badge>}
    </div>
);
