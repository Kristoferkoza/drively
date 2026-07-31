import Link from 'next/link';

import { ArrowRightIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { describeSeatsLeft } from '@/lib/course-seats';
import { formatMoney } from '@/lib/formatters/money';
import { publicRoutes } from '@/lib/routes';

import type { PublicSchoolDetails } from '../../../lib/schemas';

interface PublicSchoolOffersSectionProps {
    school: PublicSchoolDetails;
}

export const PublicSchoolOffersSection = ({
    school,
}: PublicSchoolOffersSectionProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Kursy i cennik</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            {school.courses.length === 0 && (
                <p className="text-muted-foreground text-sm">
                    Ta szkoła nie przyjmuje teraz zapisów na kursy.
                </p>
            )}
            {school.courses.map((course) => (
                <div
                    key={course.uuid}
                    className="border-border flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                >
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <Badge showIcon={false}>
                                kat. {course.category}
                            </Badge>
                            <span className="font-bold">
                                Kurs kategorii {course.category}
                            </span>
                        </div>
                        <p className="text-muted-foreground text-sm">
                            {course.theoryHours} h teorii ·{' '}
                            {course.practiceHours} h praktyki
                        </p>
                        {describeSeatsLeft(course.seatsLeft) && (
                            <p
                                className={
                                    course.seatsLeft === 0
                                        ? 'text-warning-text text-sm'
                                        : 'text-muted-foreground text-sm'
                                }
                            >
                                {describeSeatsLeft(course.seatsLeft)}
                            </p>
                        )}
                    </div>
                    <div className="flex items-center gap-4">
                        <div className="text-right">
                            <span className="text-muted-foreground text-xs">
                                od{' '}
                            </span>
                            <span className="text-primary-text text-lg font-bold">
                                {formatMoney(course.basePrice)}
                            </span>
                        </div>
                        <Button asChild variant="outline">
                            <Link
                                href={publicRoutes.courseOffer.format({
                                    citySlug: school.citySlug,
                                    schoolSlug: school.slug,
                                    courseUuid: course.uuid,
                                })}
                            >
                                Szczegóły
                                <ArrowRightIcon
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </Link>
                        </Button>
                    </div>
                </div>
            ))}
        </CardContent>
    </Card>
);
