import Link from 'next/link';

import { GraduationCap, MapPin, UserRoundCog } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import { schoolRoutes } from '@/lib/routes';

import { getTheorySessionsEmptyDescription } from '../../../shared/lib/empty-states';
import { getTheoryAttendanceBadge } from '../lib/attendance-badge';
import type { TheorySession } from '../lib/schemas';

const SessionRow = ({
    session,
    schoolSlug,
}: {
    session: TheorySession;
    schoolSlug: string;
}) => {
    const attendance = getTheoryAttendanceBadge(session);

    return (
        <Link
            href={schoolRoutes.studentTheorySession.format({
                schoolSlug,
                sessionUuid: session.uuid,
            })}
            className="focus-visible:focus-ring bg-card hover:bg-muted/50 block rounded-lg border p-4 transition-colors"
            aria-label={`Zajęcia: ${session.topic}, otwórz listę obecności`}
        >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-2">
                    <p className="font-bold break-words">{session.topic}</p>
                    <div className="text-muted-foreground space-y-1 text-xs">
                        <IconText icon={MapPin} iconClassName="size-3">
                            {session.location}
                        </IconText>
                        {session.instructor && (
                            <IconText
                                icon={UserRoundCog}
                                iconClassName="size-3"
                            >
                                {session.instructor.name}
                            </IconText>
                        )}
                    </div>
                </div>

                <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                    <p className="text-sm">
                        <DateTime date={session.startsAt} format="datetime" />
                        {' – '}
                        <DateTime date={session.endsAt} format="time" />
                    </p>
                    <Badge variant={attendance.variant}>
                        {attendance.label}
                    </Badge>
                </div>
            </div>
        </Link>
    );
};

export const TheorySessionList = ({
    sessions,
    schoolSlug,
    scopedToOwnSessions,
    canManageStudents,
}: {
    sessions: TheorySession[];
    schoolSlug: string;
    /** An empty list means something different when scoped, so the empty state names the right one. */
    scopedToOwnSessions: boolean;
    canManageStudents: boolean;
}) => {
    if (sessions.length === 0) {
        return scopedToOwnSessions ? (
            <EmptyState
                icon={GraduationCap}
                title="Nie prowadzisz żadnych zajęć teoretycznych"
                description="Zajęcia teoretyczne planuje biuro szkoły. Gdy biuro przypisze Ci prowadzenie zajęć, pojawią się na tej liście."
            />
        ) : (
            <EmptyState
                icon={GraduationCap}
                title="Brak zaplanowanych zajęć teoretycznych"
                description={getTheorySessionsEmptyDescription(
                    canManageStudents,
                )}
            />
        );
    }

    return (
        <ul className="space-y-3">
            {sessions.map((session) => (
                <li key={session.uuid}>
                    <SessionRow session={session} schoolSlug={schoolSlug} />
                </li>
            ))}
        </ul>
    );
};
