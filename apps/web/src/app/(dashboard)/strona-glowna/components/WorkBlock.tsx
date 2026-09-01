import Link from 'next/link';

import { Briefcase } from 'lucide-react';

import { SignTile } from '@/components/brand';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DashboardNavState } from '@/app/(dashboard)/lib/schemas';
import { formatTime } from '@/lib/formatters/date';
import { schoolRoutes } from '@/lib/routes';
import { formatCountPl } from '@/utils/pluralizePl';

import type { WorkDayEntry } from '../lib/workDay';

/**
 * Where this person works, and what they have on there today.
 *
 * Composed from what they hold: an office member has no lessons assigned, so
 * the day line simply does not appear and they get the school and the way in.
 * An instructor gets their day. Neither had to be classified for that, which is
 * the point.
 *
 * The schools come from the nav state rather than from the day itself, so a
 * failed day fetch degrades to the signpost instead of making the block vanish.
 */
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
                                <h3 className="min-w-0 font-bold wrap-break-word">
                                    {school.name}
                                </h3>
                            </div>

                            <Link
                                href={schoolRoutes.dashboard.format({
                                    schoolSlug: school.slug,
                                })}
                                className="focus-visible:focus-ring text-primary-text shrink-0 rounded-md text-sm font-bold underline"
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
                                    <Badge variant="warning">
                                        Do domknięcia:{' '}
                                        {formatCountPl(
                                            day.outstandingDocumentation,
                                            {
                                                one: 'lekcja',
                                                few: 'lekcje',
                                                many: 'lekcji',
                                            },
                                        )}
                                    </Badge>
                                )}

                                {day.activeStudents > 0 && (
                                    <Badge variant="default" showIcon={false}>
                                        {formatCountPl(day.activeStudents, {
                                            one: 'aktywny kursant',
                                            few: 'aktywni kursanci',
                                            many: 'aktywnych kursantów',
                                        })}
                                    </Badge>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </CardContent>
    </Card>
);
