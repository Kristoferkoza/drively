import { notFound } from 'next/navigation';

import { MapPin, UserRoundCog } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { IconText } from '@/components/IconText';
import { DateTime } from '@/components/time/DateTime';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../../lib/access';
import { SchoolAreaForbidden } from '../../../shared/components/SchoolAreaForbidden';
import { TheoryAttendanceSheet } from '../components/TheoryAttendanceSheet';
import { getSchoolTheorySession } from '../lib/api';

export const metadata = privatePageMetadata(
    'Lista obecności',
    'Odnotuj obecność kursantów na zajęciach teoretycznych.',
);

const SchoolTheorySessionPage = async ({
    params,
}: {
    params: Promise<{ slug: string; sessionuuid: string }>;
}) => {
    const { slug, sessionuuid } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const detail = await getSchoolTheorySession(slug, sessionuuid);
    if (!detail) notFound();

    const { session } = detail;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={session.topic}
                backLinkHref={schoolRoutes.studentTheory.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do zajęć teoretycznych"
            />

            <div className="bg-card space-y-2 rounded-lg border p-4">
                <p className="text-sm font-bold">
                    <DateTime date={session.startsAt} format="datetime" />
                    {' – '}
                    <DateTime date={session.endsAt} format="time" />
                </p>
                <IconText
                    icon={MapPin}
                    iconClassName="size-3"
                    className="text-muted-foreground text-xs"
                >
                    {session.location}
                </IconText>
                {session.instructor && (
                    <IconText
                        icon={UserRoundCog}
                        iconClassName="size-3"
                        className="text-muted-foreground text-xs"
                    >
                        Prowadzi: {session.instructor.name}
                    </IconText>
                )}
                {session.notes && (
                    <p className="text-muted-foreground text-xs">
                        {session.notes}
                    </p>
                )}
            </div>

            <TheoryAttendanceSheet detail={detail} schoolSlug={slug} />
        </div>
    );
};

export default SchoolTheorySessionPage;
