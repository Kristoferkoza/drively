import Link from 'next/link';

import { Briefcase } from 'lucide-react';

import { ActiveStudentsHint } from '@/components/ActiveStudentsHint';
import { Heading } from '@/components/Heading';
import { SignTile } from '@/components/brand';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DashboardNavState } from '@/app/(dashboard)/lib/schemas';
import { formatTime } from '@/lib/formatters/date';
import { formatOwnStudents } from '@/lib/formatters/number';
import { schoolRoutes } from '@/lib/routes';
import { formatCountPl } from '@/utils/pluralize-pl';

import type { WorkDayEntry } from '../lib/work-day';

// Composed from what this person holds, with nothing classified: an office member
// has no lessons, so the day line does not appear. The schools come from the nav
// state, so a failed day fetch degrades to the signpost.
export const WorkBlock = ({
    schools,
    entries,
    marker = false,
}: {
    schools: DashboardNavState['schools'];
    entries: readonly WorkDayEntry[];
    marker?: boolean;
}) => (
    <Card marker={marker}>
        <CardHeader>
            <CardTitle>Twoja praca</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
            {schools.map((school) => {
                const day = entries.find(
                    (entry) => entry.schoolUuid === school.uuid,
                );

                return (
                    <div
                        key={school.uuid}
                        className="border-border space-y-2 border-b pb-4 last:border-b-0 last:pb-0"
                    >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex min-w-0 items-center gap-3">
                                <SignTile
                                    icon={Briefcase}
                                    variant="soft"
                                    size="sm"
                                />
                                <Heading
                                    level={3}
                                    className="min-w-0 wrap-break-word"
                                >
                                    {school.name}
                                </Heading>
                            </div>

                            <Link
                                href={schoolRoutes.dashboard.format({
                                    schoolSlug: school.slug,
                                })}
                                className="focus-visible:focus-ring text-primary-text inline-flex shrink-0 items-center rounded-md text-sm font-bold underline max-sm:min-h-11"
                            >
                                Przejdź do panelu szkoły
                            </Link>
                        </div>

                        {day && (
                            <div className="flex flex-wrap items-center gap-2 pl-11">
                                {day.lessonsToday > 0 && (
                                    <Badge variant="default" showIcon={false}>
                                        Dziś{' '}
                                        {formatCountPl(day.lessonsToday, {
                                            one: 'jazda',
                                            few: 'jazdy',
                                            many: 'jazd',
                                        })}
                                        {day.nextLessonAt
                                            ? `, najbliższa ${formatTime(day.nextLessonAt)}`
                                            : ''}
                                    </Badge>
                                )}

                                {day.outstandingDocumentation > 0 && (
                                    <Link
                                        href={schoolRoutes.lessonTab.format({
                                            schoolSlug: school.slug,
                                            tab: 'do-uzupelnienia',
                                        })}
                                        className="focus-visible:focus-ring inline-flex items-center rounded-md max-sm:min-h-11"
                                    >
                                        <Badge
                                            variant="warning"
                                            className="underline"
                                        >
                                            Do domknięcia:{' '}
                                            {formatCountPl(
                                                day.outstandingDocumentation,
                                                {
                                                    one: 'wpis dokumentacji',
                                                    few: 'wpisy dokumentacji',
                                                    many: 'wpisów dokumentacji',
                                                },
                                            )}
                                        </Badge>
                                    </Link>
                                )}

                                {day.activeStudents > 0 && (
                                    <span className="inline-flex items-center gap-1">
                                        <Badge
                                            variant="default"
                                            showIcon={false}
                                        >
                                            {formatOwnStudents(
                                                day.activeStudents,
                                            )}
                                        </Badge>
                                        <ActiveStudentsHint />
                                    </span>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </CardContent>
    </Card>
);
