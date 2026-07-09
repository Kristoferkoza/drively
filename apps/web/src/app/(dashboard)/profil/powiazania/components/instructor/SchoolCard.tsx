'use client';

import { Calendar, Users } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent } from '@/components/ui/card';

import type { InstructorAffiliation } from '../../lib/schemas';
import { formatDateTimeLabel } from '../../lib/utils';
import { CategoriesBadges } from './CategoriesBadges';
import { PermissionsList } from './PermissionsList';
import { SchoolHeader } from './SchoolHeader';

export const SchoolCard = ({ school }: { school: InstructorAffiliation }) => {
    const hasStudents = typeof school.activeStudents === 'number';
    const hasNextLesson = Boolean(school.nextLessonAt);
    const hasPermissions = school.permissions.length > 0;
    const hasCategories = school.categories.length > 0;

    const nextLessonLabel = hasNextLesson
        ? formatDateTimeLabel(school.nextLessonAt!)
        : null;

    return (
        <Card className="border-border border shadow-sm">
            <CardContent className="space-y-4 p-4">
                {/* Header */}
                <SchoolHeader name={school.name} city={school.city} />

                {/* Stats row */}
                <div className="flex flex-wrap items-center gap-5 text-xs">
                    {hasCategories && (
                        <CategoriesBadges categories={school.categories} />
                    )}

                    {hasStudents && (
                        <IconText
                            icon={Users}
                            className="gap-1 font-bold"
                            iconClassName="size-4"
                        >
                            {school.activeStudents}
                        </IconText>
                    )}

                    {hasNextLesson && (
                        <IconText
                            icon={Calendar}
                            className="gap-1"
                            iconClassName="size-4"
                        >
                            {nextLessonLabel}
                        </IconText>
                    )}
                </div>

                {hasPermissions && (
                    <PermissionsList permissions={school.permissions} />
                )}
            </CardContent>
        </Card>
    );
};
