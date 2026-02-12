'use client';

import { Building2, Calendar, MapPin, Users } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import type { InstructorAffiliation } from '../../lib/schemas';
import { formatDateTimeLabel } from '../../lib/utils';
import { PermissionsList } from './PermissionsList';

export const SchoolCard = ({ school }: { school: InstructorAffiliation }) => (
    <Card className="border-border border shadow-sm">
        <CardContent className="space-y-4 p-4">
            {/* Header */}
            <div className="flex items-center gap-3">
                <div className="bg-secondary/10 flex size-11 shrink-0 items-center justify-center rounded-xl">
                    <Building2
                        className="text-secondary size-5"
                        aria-hidden="true"
                    />
                </div>

                <div>
                    <h3 className="text-foreground text-sm font-bold">
                        {school.name}
                    </h3>

                    <p className="text-muted-foreground mt-0.5 flex items-center gap-1 text-xs">
                        <MapPin
                            className="size-3 shrink-0"
                            aria-hidden="true"
                        />
                        {school.city}
                    </p>
                </div>
            </div>

            {/* Stats row */}
            <div className="flex flex-wrap items-center gap-5 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-muted-foreground">Kategorie:</span>
                    <div className="flex flex-wrap gap-1">
                        {school.categories.map((c) => (
                            <Badge
                                key={c}
                                variant="primary"
                                showIcon={false}
                                className="text-xxs px-1.5 py-0"
                            >
                                {c}
                            </Badge>
                        ))}
                    </div>
                </div>

                {typeof school.activeStudents === 'number' && (
                    <IconText
                        icon={Users}
                        className="gap-1 font-bold"
                        iconClassName="size-4"
                    >
                        {school.activeStudents}
                    </IconText>
                )}

                {school.nextLessonAt && (
                    <IconText
                        icon={Calendar}
                        className="gap-1"
                        iconClassName="size-4"
                    >
                        {formatDateTimeLabel(school.nextLessonAt)}
                    </IconText>
                )}
            </div>

            {school.permissions.length > 0 && (
                <PermissionsList permissions={school.permissions} />
            )}
        </CardContent>
    </Card>
);
