import Image from 'next/image';
import { useRouter } from 'next/navigation';

import { CheckCircle, MapPin, Star } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import type { Category } from '@/lib/category';
import type { DrivingSchool } from '@/lib/school/schemas';

import { SchoolCategories } from './SchoolCategories';

interface SchoolCardProps {
    school: DrivingSchool;
    selectedCategory: Category | null;
}

const getCheapestCourse = (courses: DrivingSchool['courses']) => {
    return courses.reduce<(typeof courses)[number] | null>(
        (cheapest, current) => {
            if (!cheapest) return current;
            return current.basePrice < cheapest.basePrice ? current : cheapest;
        },
        null,
    );
};

export const SchoolCard = ({ school, selectedCategory }: SchoolCardProps) => {
    const router = useRouter();
    const course = selectedCategory
        ? (school.courses.find((c) => c.category === selectedCategory) ?? null)
        : getCheapestCourse(school.courses);

    const imageSrc =
        school.imageUrl ||
        'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800';

    const href =
        `/wyszukiwarka/szkoly/${school.uuid}` +
        (selectedCategory
            ? `?${new URLSearchParams({ category: selectedCategory })}`
            : '');

    return (
        <Card
            className="border-border cursor-pointer overflow-hidden transition-all duration-200 hover:shadow-lg"
            role="link"
            tabIndex={0}
            onClick={() => router.push(href)}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') router.push(href);
            }}
        >
            <div className="relative h-36 overflow-hidden">
                <Image
                    src={imageSrc}
                    alt={`Zdjęcie szkoły: ${school.name}`}
                    fill
                    sizes="(max-width: 768px) 100vw, 600px"
                    className="object-cover"
                    priority={false}
                />
                <div className="absolute top-3 right-3 flex gap-2">
                    <Badge className="bg-background/90 text-foreground border-0 backdrop-blur-sm">
                        <Star
                            className="size-3 fill-yellow-500 text-yellow-500"
                            aria-hidden="true"
                        />
                        {school.rating.toFixed(1)}
                    </Badge>
                </div>
            </div>

            <CardContent className="space-y-4 p-4">
                <div className="space-y-1">
                    <h3 className="text-foreground text-lg font-bold">
                        {school.name}
                    </h3>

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

                <SchoolCategories
                    categories={school.categories}
                    selectedCategory={selectedCategory}
                />

                <div className="border-border flex items-center justify-between border-t pt-3">
                    <div className="text-muted-foreground flex items-center gap-2 text-sm">
                        <CheckCircle
                            className="size-4 text-green-600"
                            aria-hidden="true"
                        />
                        <span>Zdawalność {school.passRate}%</span>
                    </div>
                    {course && (
                        <div className="text-right">
                            <span className="text-muted-foreground text-xs">
                                od{' '}
                            </span>
                            <span className="text-primary font-bold">
                                {course.basePrice.toLocaleString('pl-PL')} zł
                            </span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
