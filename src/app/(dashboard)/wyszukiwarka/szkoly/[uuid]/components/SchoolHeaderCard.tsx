import { MapPin, Star } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { Category } from '@/lib/category';
import type { DrivingSchoolDetails } from '@/lib/school/schemas';

export const SchoolHeaderCard = ({
    school,
    selectedCategory,
}: {
    school: DrivingSchoolDetails;
    selectedCategory: Category | null;
}) => {
    return (
        <Card>
            <CardContent className="p-4 space-y-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 space-y-1">
                        <h1 className="text-foreground text-xl font-bold">
                            {school.name}
                        </h1>

                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <MapPin
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span className="truncate">
                                {school.address}, {school.city}
                            </span>
                        </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1">
                        <div className="flex items-center gap-1">
                            <Star
                                className="size-5 shrink-0 fill-yellow-500 text-yellow-500"
                                aria-hidden="true"
                            />
                            <span className="text-lg font-bold">
                                {school.rating.toFixed(1)}
                            </span>
                        </div>
                        <span className="text-muted-foreground text-xs">
                            {school.reviewCount} opinii
                        </span>
                    </div>
                </div>

                <div className="flex flex-wrap gap-2">
                    {school.categories.map((cat) => (
                        <Badge
                            key={cat}
                            variant={
                                cat === selectedCategory
                                    ? 'default'
                                    : 'secondary'
                            }
                        >
                            Kat. {cat}
                        </Badge>
                    ))}
                </div>

                <div className="border-border flex items-center gap-4 border-y py-3">
                    <Metric
                        label="Zdawalność"
                        value={`${school.passRate}%`}
                        valueClassName="text-green-600"
                    />
                    <Separator orientation="vertical" className="h-10" />
                    <Metric
                        label="Instruktorów"
                        value={`${school.instructors.length}`}
                    />
                    <Separator orientation="vertical" className="h-10" />
                    <Metric
                        label="Pojazdów"
                        value={`${school.vehicles.length}`}
                    />
                </div>

                <p className="text-muted-foreground text-sm">
                    {school.description}
                </p>
            </CardContent>
        </Card>
    );
};

const Metric = ({
    label,
    value,
    valueClassName,
}: {
    label: string;
    value: string;
    valueClassName?: string;
}) => (
    <div className="flex-1 text-center">
        <p
            className={['text-foreground text-2xl font-bold', valueClassName]
                .filter(Boolean)
                .join(' ')}
        >
            {value}
        </p>
        <p className="text-muted-foreground text-xs">{label}</p>
    </div>
);
