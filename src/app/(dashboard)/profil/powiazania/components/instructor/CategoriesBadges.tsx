import { Badge } from '@/components/ui/badge';

export const CategoriesBadges = ({ categories }: { categories: string[] }) => (
    <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground">Kategorie:</span>

        <div className="flex flex-wrap gap-1">
            {categories.map((c, idx) => (
                <Badge
                    key={`${c}-${idx}`}
                    variant="primary"
                    showIcon={false}
                    className="text-xxs px-1.5 py-0"
                >
                    {c}
                </Badge>
            ))}
        </div>
    </div>
);
