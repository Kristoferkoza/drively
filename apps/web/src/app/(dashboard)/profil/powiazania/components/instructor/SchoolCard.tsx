'use client';

import { Calendar, Users } from 'lucide-react';

import { ActiveStudentsHint } from '@/components/ActiveStudentsHint';
import { IconText } from '@/components/IconText';
import { Card, CardContent } from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import { formatCountPl } from '@/utils/pluralize-pl';

import type { InstructorAffiliation } from '../../lib/schemas';
import { CategoriesBadges } from './CategoriesBadges';
import { SchoolHeader } from './SchoolHeader';

export const SchoolCard = ({ school }: { school: InstructorAffiliation }) => {
    const hasStudents = typeof school.activeStudents === 'number';
    const hasNextLesson = Boolean(school.nextLessonAt);
    const hasCategories = school.categories.length > 0;

    const nextLessonLabel = hasNextLesson
        ? formatDateTime(school.nextLessonAt)
        : null;

    return (
        <Card className="border-border border">
            <CardContent className="space-y-4 p-4">
                {/* Header */}
                <SchoolHeader name={school.name} city={school.city} />

                {/* Stats row */}
                <div className="flex flex-wrap items-center gap-5 text-xs">
                    {hasCategories && (
                        <CategoriesBadges categories={school.categories} />
                    )}

                    {/* Both values used to stand next to an icon and nothing
                        else, so a number and a date could not be read without
                        going to the serializer to find out what they counted. */}
                    {hasStudents && (
                        <IconText
                            icon={Users}
                            className="gap-1"
                            iconClassName="size-4"
                        >
                            {formatCountPl(school.activeStudents ?? 0, {
                                one: 'aktywny kursant',
                                few: 'aktywni kursanci',
                                many: 'aktywnych kursantów',
                            })}
                            <ActiveStudentsHint />
                        </IconText>
                    )}

                    {hasNextLesson && (
                        <IconText
                            icon={Calendar}
                            className="gap-1"
                            iconClassName="size-4"
                        >
                            Najbliższa jazda: {nextLessonLabel}
                        </IconText>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
