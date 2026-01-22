import Image from 'next/image';
import { useRouter } from 'next/navigation';

import { CheckCircle, MapPin, Star } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import type { Category } from '@/lib/category';

import type { DrivingSchool } from '../lib/constants';

interface SchoolCardProps {
    school: DrivingSchool;
    selectedCategory: Category;
}

export const SchoolCard = ({ school, selectedCategory }: SchoolCardProps) => {
    const router = useRouter();
    const course = selectedCategory
        ? school.courses.find((c) => c.category === selectedCategory)
        : school.courses[0];

    const imageSrc =
        school.images[0] ||
        'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=800';

    return (
        <Card
            className="border-border cursor-pointer overflow-hidden transition-all duration-200 hover:shadow-lg"
            onClick={() =>
                router.push(
                    `/app/courses/schools/${school.id}?category=${selectedCategory}`,
                )
            }
        >
            <div className="relative h-36 overflow-hidden">
                <Image
                    src={imageSrc}
                    alt={school.name}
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

            <CardContent className="p-4">
                <h3 className="text-foreground mb-1 line-clamp-1 font-bold">
                    {school.name}
                </h3>

                <div className="text-muted-foreground mb-3 flex items-center gap-1 text-sm">
                    <MapPin className="size-4" />
                    <span className="truncate">
                        {school.address}, {school.city}
                    </span>
                </div>

                <div className="mb-3 flex flex-wrap gap-2">
                    {school.categories.slice(0, 4).map((c) => (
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
                    {school.categories.length > 4 && (
                        <Badge>+{school.categories.length - 4}</Badge>
                    )}
                </div>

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
