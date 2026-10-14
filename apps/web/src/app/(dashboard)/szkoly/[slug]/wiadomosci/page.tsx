import { MessageCircle } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EmptyState, EmptyStateAction } from '@/components/EmptyState';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { ThreadListItem } from './components/ThreadListItem';
import { getSchoolChatThreads } from './lib/api';

export const metadata = privatePageMetadata(
    'Wiadomości szkoły',
    'Obsługuj wiadomości od kursantów i komunikację prowadzoną przez szkołę jazdy.',
);
const SchoolMessagesPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['chat:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const threads = await getSchoolChatThreads(slug);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Wiadomości"
                description="Czat z kursantami szkoły"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            {threads.length === 0 ? (
                <EmptyState
                    icon={MessageCircle}
                    title="Brak wiadomości od kursantów."
                    description="Wątki pojawią się tutaj, gdy kursant napisze pierwszą wiadomość - albo gdy Ty napiszesz do kursanta z jego karty."
                    action={
                        access.canViewStudents ? (
                            <EmptyStateAction
                                href={schoolRoutes.students.format({
                                    schoolSlug: slug,
                                })}
                            >
                                Przejdź do kursantów
                            </EmptyStateAction>
                        ) : undefined
                    }
                />
            ) : (
                <div className="space-y-2">
                    {threads.map((thread) => (
                        <ThreadListItem
                            key={thread.enrollmentUuid}
                            schoolSlug={slug}
                            thread={thread}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default SchoolMessagesPage;
